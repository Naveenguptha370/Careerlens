import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import multer from 'multer';
import { AppError } from '../utils/AppError.js';
import { sendError } from '../utils/apiResponse.js';
import { logger } from '../config/logger.js';

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    sendError(
      res,
      400,
      'VALIDATION_ERROR',
      'Validation failed',
      err.errors.map((e) => ({ field: e.path.join('.'), message: e.message }))
    );
    return;
  }

  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Uploaded file exceeds the maximum allowed size.' : err.message;
    sendError(res, 400, 'UPLOAD_ERROR', message);
    return;
  }

  const prismaErr = err as { code?: string; meta?: Record<string, unknown> };
  if (prismaErr?.code === 'P2002') {
    sendError(res, 409, 'UNIQUE_CONSTRAINT', 'A record with that unique value already exists.');
    return;
  }
  if (prismaErr?.code === 'P2025') {
    sendError(res, 404, 'NOT_FOUND', 'The requested record was not found.');
    return;
  }

  logger.error('Unhandled error', {
    method: req.method,
    path: req.path,
    error: err instanceof Error ? err.message : String(err),
  });

  sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected server error occurred.');
}
