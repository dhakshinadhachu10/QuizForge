const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validateMiddleware');
const { authenticateUser, requireAdmin } = require('../middleware/authMiddleware');
const {
  createStudent,
  getStudents,
  getStudentById,
  toggleStudentStatus,
  deleteStudent,
} = require('../controllers/studentController');

// All routes require authenticated Admin
router.use(authenticateUser, requireAdmin);

router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Student name is required'),
    body('email').isEmail().withMessage('Valid email address is required'),
  ],
  validate,
  createStudent
);

router.get('/', getStudents);
router.get('/:id', getStudentById);
router.patch('/:id/status', toggleStudentStatus);
router.delete('/:id', deleteStudent);

module.exports = router;
