export const sendSuccess = (res, { statusCode = 200, message = 'OK', data = null, meta = null } = {}) => {
  const payload = {
    status: 'success',
    message,
    data,
  };
  if (meta) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
};

export const sendError = (res, { statusCode = 500, message = 'Internal server error', code = 'INTERNAL_ERROR', details = null } = {}) => {
  const payload = {
    status: 'error',
    message,
    code,
  };
  if (details) {
    payload.details = details;
  }
  return res.status(statusCode).json(payload);
};

export default {
  sendSuccess,
  sendError,
};
