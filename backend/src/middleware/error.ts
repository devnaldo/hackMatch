import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function notFound(req: Request, res: Response) {
  res.status(404).json({
    success: false,
    data: null,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
}

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Validation failed.',
      errors: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  const status = typeof err?.status === 'number' ? err.status : 500;
  const isProduction = process.env.NODE_ENV === 'production';
  const message = isProduction && status >= 500 ? 'Internal server error.' : err?.message || 'Internal server error.';

  if (status >= 500 && !isProduction) {
    console.error('Unhandled server error:', err);
  }

  return res.status(status).json({
    success: false,
    data: null,
    message,
  });
}
