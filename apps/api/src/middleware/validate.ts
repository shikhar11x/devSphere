import type { RequestHandler } from 'express';
import type { ZodSchema } from 'zod';
import { AppError } from '../lib/errors';

export const validate =
  (schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body'): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const flat = result.error.flatten();
      const hasFields = Object.keys(flat.fieldErrors).length > 0;
      return next(
        new AppError(
          400,
          'VALIDATION_ERROR',
          hasFields ? 'Please check the highlighted fields' : flat.formErrors[0] ?? 'Invalid request',
          flat.fieldErrors,
        ),
      );
    }
    (req as any)[source] = result.data;
    next();
  };