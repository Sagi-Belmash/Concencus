import { reports, type Db } from '@consensus/db';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createReport } from '../src/services/reports';
import { CONTAINER_START_TIMEOUT_MS, makeDebate, makeUser, startTestDb, type TestDb } from './testDb';

let t: TestDb;
let db: Db;

beforeAll(async () => {
  t = await startTestDb();
  db = t.db;
}, CONTAINER_START_TIMEOUT_MS);
afterAll(() => t?.stop());

describe('createReport concurrency', () => {
  it('10 simultaneous reports of the same target by one user make exactly one row', async () => {
    const debateId = await makeDebate(db, await makeUser(db));
    const reporterId = await makeUser(db);

    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        createReport(db, reporterId, { targetType: 'debate', targetId: debateId, reason: 'spam' }),
      ),
    );

    const ids = new Set(results.map((r) => r.id));
    expect(ids.size).toBe(1);
    const rows = await db.select({ id: reports.id }).from(reports).where(eq(reports.reporterId, reporterId));
    expect(rows).toHaveLength(1);
  });
});
