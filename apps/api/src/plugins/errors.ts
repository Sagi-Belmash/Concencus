import { isAppError, type ErrorCode } from '@consensus/shared';
import type { FastifyError, FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod';

/** Fastify/plugin 4xx errors without an AppError: map the status to a shared code. */
const STATUS_CODE: Partial<Record<number, ErrorCode>> = {
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  429: 'RATE_LIMITED',
};

/** Services throw `AppError` from @consensus/shared; this maps everything to `{ code, message }`. */
export const errorsPlugin = fp(async (app: FastifyInstance) => {
  app.setNotFoundHandler((_req, reply) => {
    void reply.status(404).send({ code: 'NOT_FOUND', message: 'Route not found' });
  });

  app.setErrorHandler((err: FastifyError, req, reply) => {
    if (isAppError(err)) {
      if (err.status >= 500) req.log.error(err);
      return reply.status(err.status).send(err.toBody());
    }
    if (hasZodFastifySchemaValidationErrors(err)) {
      return reply.status(400).send({ code: 'VALIDATION', message: err.message });
    }
    if (err.statusCode && err.statusCode < 500) {
      const code = STATUS_CODE[err.statusCode] ?? 'VALIDATION';
      return reply.status(err.statusCode).send({ code, message: err.message });
    }
    req.log.error(err);
    return reply.status(500).send({ code: 'INTERNAL', message: 'Something went wrong' });
  });
});
