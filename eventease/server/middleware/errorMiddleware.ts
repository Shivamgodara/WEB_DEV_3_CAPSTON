import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function notFoundMiddleware(req: Request, _res: Response, next: NextFunction): void {
  if (req.originalUrl.startsWith('/api')) {
    next(new AppError(`API endpoint not found: ${req.method} ${req.originalUrl}`, 404));
    return;
  }
  next();
}

export function errorHandlerMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  let statusCode = 500;
  let message = 'An unexpected server error occurred.';

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Uploaded image exceeds the 5 MB size limit.'
      : `File upload error: ${err.message}`;
  } else if (err && typeof err === 'object') {
    const anyErr = err as {
      name?: string;
      code?: number;
      message?: string;
      keyValue?: Record<string, unknown>;
      errors?: Record<string, { message?: string }>;
    };

    if (anyErr.name === 'ValidationError' && anyErr.errors) {
      statusCode = 400;
      message = Object.values(anyErr.errors)
        .map((e) => e.message || 'Invalid field')
        .join('. ');
    } else if (anyErr.code === 11000) {
      statusCode = 409;
      const fields = anyErr.keyValue ? Object.keys(anyErr.keyValue).join(', ') : 'record';
      message = `Duplicate value for ${fields}. This record already exists.`;
    } else if (anyErr.name === 'CastError') {
      statusCode = 400;
      message = 'Invalid resource identifier format.';
    } else if (anyErr.name === 'JsonWebTokenError' || anyErr.name === 'TokenExpiredError') {
      statusCode = 401;
      message = 'Authentication session expired or invalid. Please sign in again.';
    } else if (anyErr.message) {
      message = anyErr.message;
    }
  }

  if (statusCode >= 500) {
    console.error('[ServerError]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}
