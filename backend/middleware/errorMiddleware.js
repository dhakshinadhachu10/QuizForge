const { sendError } = require('../utils/responseHandler');

const errorHandler = (err, req, res, next) => {
  console.error('[Unhandled Error]', err);

  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  const message = err.message || 'Internal Server Error';

  return sendError(
    res,
    statusCode,
    message,
    process.env.NODE_ENV === 'production' ? [] : [err.stack]
  );
};

module.exports = errorHandler;
