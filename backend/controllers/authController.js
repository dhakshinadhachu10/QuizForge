const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/responseHandler');

/**
 * Admin Login
 * POST /api/auth/admin/login
 */
const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(res, 400, 'Email and password are required.');
    }

    const user = await User.findOne({ email: email.toLowerCase(), role: 'admin' }).select('+password');
    if (!user) {
      return sendError(res, 401, 'Invalid admin credentials.');
    }

    if (!user.isActive) {
      return sendError(res, 403, 'Account is deactivated. Contact system admin.');
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return sendError(res, 401, 'Invalid admin credentials.');
    }

    // Set Session
    req.session.userId = user._id;
    req.session.role = user.role;

    return sendSuccess(res, 200, 'Admin login successful', {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return sendError(res, 500, 'Login failed', error.message);
  }
};

/**
 * Student Login
 * POST /api/auth/student/login
 */
const studentLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(res, 400, 'Email and password are required.');
    }

    const user = await User.findOne({ email: email.toLowerCase(), role: 'student' }).select('+password');
    if (!user) {
      return sendError(res, 401, 'Invalid student email or password.');
    }

    if (!user.isActive) {
      return sendError(res, 403, 'Your student account has been deactivated.');
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return sendError(res, 401, 'Invalid student email or password.');
    }

    // Set Session
    req.session.userId = user._id;
    req.session.role = user.role;

    return sendSuccess(res, 200, 'Student login successful', {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isFirstLogin: user.isFirstLogin,
      },
    });
  } catch (error) {
    return sendError(res, 500, 'Student login failed', error.message);
  }
};

/**
 * Logout
 * POST /api/auth/logout
 */
const logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return sendError(res, 500, 'Logout failed.');
    }
    res.clearCookie('connect.sid');
    return sendSuccess(res, 200, 'Logged out successfully.');
  });
};

/**
 * Get Current User Profile
 * GET /api/auth/me
 */
const me = async (req, res) => {
  try {
    if (!req.session || !req.session.userId) {
      return sendError(res, 401, 'Not authenticated');
    }

    const user = await User.findById(req.session.userId);
    if (!user) {
      return sendError(res, 401, 'User profile not found');
    }

    return sendSuccess(res, 200, 'User profile fetched', { user });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch user profile', error.message);
  }
};

/**
 * Change Password (e.g. on first login or student profile)
 * POST /api/auth/change-password
 */
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!newPassword || newPassword.length < 8) {
      return sendError(res, 400, 'New password must be at least 8 characters long.');
    }

    const user = await User.findById(req.session.userId).select('+password');
    if (!user) {
      return sendError(res, 404, 'User not found.');
    }

    // If not first login, verify current password
    if (!user.isFirstLogin && currentPassword) {
      const isMatch = await user.matchPassword(currentPassword);
      if (!isMatch) {
        return sendError(res, 400, 'Current password is incorrect.');
      }
    }

    user.password = newPassword;
    user.isFirstLogin = false;
    await user.save();

    return sendSuccess(res, 200, 'Password updated successfully.', {
      isFirstLogin: user.isFirstLogin,
    });
  } catch (error) {
    return sendError(res, 500, 'Password update failed', error.message);
  }
};

module.exports = {
  adminLogin,
  studentLogin,
  logout,
  me,
  changePassword,
};
