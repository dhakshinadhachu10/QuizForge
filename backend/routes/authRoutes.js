const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validateMiddleware');
const { authenticateUser } = require('../middleware/authMiddleware');
const {
  adminLogin,
  studentLogin,
  logout,
  me,
  changePassword,
} = require('../controllers/authController');

// Admin Login
router.post(
  '/admin/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  adminLogin
);

// Student Login
router.post(
  '/student/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  studentLogin
);

// Logout
router.post('/logout', logout);

// Me (Session user check)
router.get('/me', me);

// Change Password
router.post(
  '/change-password',
  authenticateUser,
  [body('newPassword').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')],
  validate,
  changePassword
);

module.exports = router;
