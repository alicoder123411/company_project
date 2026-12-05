import logger from '../utils/logger.js';
import { sendError } from '../utils/apiResponse.js';
import env from '../config/env.js';

export const errorMiddleware = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || err.status || 500;
  const code = err.code || (statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR');

  logger.error(err.message || 'Unhandled error', {
    method: req.method,
    url: req.originalUrl,
    statusCode,
    code,
  });

  return sendError(res, {
    statusCode,
    message: err.message || 'An unexpected error occurred',
    code,
    details: env.nodeEnv === 'development' && err.details ? err.details : undefined,
  });
};

export default errorMiddleware;
