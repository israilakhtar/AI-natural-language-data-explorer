import multer from 'multer';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: `File exceeds the maximum allowed size of ${env.MAX_FILE_SIZE_MB} MB.`,
      });
    }
    return res.status(400).json({ error: err.message });
  }

  const statusCode = err.statusCode && Number.isInteger(err.statusCode) ? err.statusCode : 500;

  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error('[Server Error]', err.message);
  }

  const message =
    statusCode >= 500 && env.NODE_ENV === 'production'
      ? 'An unexpected internal error occurred.'
      : err.message || 'An unexpected error occurred.';

  return res.status(statusCode).json({ error: message });
}
