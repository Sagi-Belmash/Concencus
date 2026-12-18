import { Queue, Worker, type Job } from 'bullmq';
import { Redis } from 'ioredis';
import { REPEATABLE_JOBS, type JobDeps, type RepeatableJob } from './registry';

export const JOBS_QUEUE = 'consensus-jobs';
/** Max wait for a graceful worker/queue close before dropping the connection. */
const CLOSE_TIMEOUT_MS = 5000;

export type JobRunner = { queue: Queue; worker: Worker; close: () => Promise<void> };

type StartOptions = {
  redisUrl: string;
  deps: JobDeps;
  jobs?: readonly RepeatableJob[];
  queueName?: string;
};

/** Runs one job by name. Exported for tests and manual runs. */
export async function runJob(jobs: readonly RepeatableJob[], name: string, deps: JobDeps): Promise<unknown> {
  const job = jobs.find((j) => j.name === name);
  if (!job) throw new Error(`Unknown job "${name}"`);
  return job.run(deps);
}

/**
 * Queue + worker inside the API process (Render free has no background workers).
 * Dedicated ioredis connection: BullMQ needs maxRetriesPerRequest: null.
 * Schedulers are upserted by stable id, so calling this on every boot never duplicates them.
 * Never throws: if Redis is down, errors are logged and BullMQ keeps retrying.
 */
export function startJobs(opts: StartOptions): JobRunner {
  const jobs = opts.jobs ?? REPEATABLE_JOBS;
  const name = opts.queueName ?? JOBS_QUEUE;
  const { log } = opts.deps;
  const connection = new Redis(opts.redisUrl, { maxRetriesPerRequest: null });
  connection.on('error', (err) => log.warn({ err }, 'jobs: redis error'));

  const queue = new Queue(name, { connection });
  queue.on('error', (err) => log.warn({ err }, 'jobs: queue error'));
  const worker = new Worker(name, (job: Job) => runJob(jobs, job.name, opts.deps), { connection, concurrency: 1 });
  worker.on('error', (err) => log.warn({ err }, 'jobs: worker error'));
  worker.on('failed', (job, err) => log.error({ err, job: job?.name }, 'jobs: job failed'));

  // Not awaited: boot must not wait on (or crash because of) Redis.
  void scheduleAll(queue, jobs).catch((err: unknown) => log.error({ err }, 'jobs: could not register schedulers'));

  return {
    queue,
    worker,
    close: async () => {
      // Redis down: a graceful worker close waits forever, so force it.
      const force = connection.status !== 'ready';
      const graceful = Promise.allSettled([worker.close(force), queue.close()]).then(() => true);
      const timeout = new Promise<false>((r) => setTimeout(() => r(false), CLOSE_TIMEOUT_MS).unref());
      if (!(await Promise.race([graceful, timeout]))) await worker.close(true).catch(() => undefined);
      connection.disconnect();
    },
  };
}

/** One scheduler per job, id = job name. */
export async function scheduleAll(queue: Queue, jobs: readonly RepeatableJob[]): Promise<void> {
  for (const job of jobs) {
    await queue.upsertJobScheduler(job.name, { every: job.everyMs }, { name: job.name });
  }
}
