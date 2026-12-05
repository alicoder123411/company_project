import { sendError } from '../utils/apiResponse.js';

export const notFoundMiddleware = (req, res) => {
  return sendError(res, {
    statusCode: 404,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    code: 'ROUTE_NOT_FOUND',
  });
};

export default notFoundMiddleware;
