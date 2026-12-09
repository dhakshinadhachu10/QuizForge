const { validationResult } = require('express-validator');
const { sendError } = require('../utils/responseHandler');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
    }));
    return sendError(res, 400, 'Validation failed. Please check your inputs.', formattedErrors);
  }
  next();
};

module.exports = validate;
