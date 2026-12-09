const User = require('../models/User');
const { sendError } = require('../utils/responseHandler');

/**
 * Authenticate session user
 */
const authenticateUser = async (req, res, next) => {
  try {
    if (!req.session || !req.session.userId) {
      return sendError(res, 401, 'Unauthorized. Session expired or invalid. Please log in.');
    }

    const user = await User.findById(req.session.userId);
    if (!user) {
      req.session.destroy();
      return sendError(res, 401, 'Account not found. Please log in again.');
    }

    if (!user.isActive) {
      req.session.destroy();
      return sendError(res, 403, 'Your account has been deactivated. Please contact administrator.');
    }

    req.user = user;
    next();
  } catch (error) {
    return sendError(res, 500, 'Authentication check failed.', error.message);
  }
};

/**
 * Admin role requirement middleware
 */
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return sendError(res, 403, 'Forbidden. Access restricted to System Administrators.');
  }
  next();
};

/**
 * Student role requirement middleware
 */
const requireStudent = (req, res, next) => {
  if (!req.user || req.user.role !== 'student') {
    return sendError(res, 403, 'Forbidden. Access restricted to Students.');
  }
  next();
};

module.exports = {
  authenticateUser,
  requireAdmin,
  requireStudent,
};
