import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodSchema } from 'zod';
import { AppError } from '../utils/AppError.js';

export function validate(schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req[source]);
      req[source] = parsed;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return next(
          AppError.badRequest(
            'Validation failed',
            err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
            'VALIDATION_ERROR'
          )
        );
      }
      next(err);
    }
  };
}
