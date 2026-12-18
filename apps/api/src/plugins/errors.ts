import type { FastifyError, FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod';

/**
 * Throw this from routes/services. `code` should be one of the error codes in
 * @consensus/shared (A1 defines the union; kept as string here so the scaffold
 * does not depend on the contract).
 */
export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message);
  }
}

export const errorsPlugin = fp(async (app: FastifyInstance) => {
  app.setNotFoundHandler((_req, reply) => {
    void reply.status(404).send({ code: 'NOT_FOUND', message: 'Route not found' });
  });

  app.setErrorHandler((err: FastifyError | AppError, req, reply) => {
    if (err instanceof AppError) {
      return reply.status(err.statusCode).send({ code: err.code, message: err.message });
    }
    if (hasZodFastifySchemaValidationErrors(err)) {
      return reply.status(400).send({ code: 'VALIDATION', message: err.message });
    }
    if (err.statusCode === 429) {
      return reply.status(429).send({ code: 'RATE_LIMITED', message: err.message });
    }
    if (err.statusCode && err.statusCode < 500) {
      return reply.status(err.statusCode).send({ code: 'VALIDATION', message: err.message });
    }
    req.log.error(err);
    return reply.status(500).send({ code: 'INTERNAL', message: 'Something went wrong' });
  });
});
