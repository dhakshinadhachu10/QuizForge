const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validateMiddleware');
const { authenticateUser, requireAdmin } = require('../middleware/authMiddleware');
const {
  createQuiz,
  getQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
  publishQuiz,
  closeQuiz,
  assignStudents,
} = require('../controllers/quizController');

// All routes require Admin
router.use(authenticateUser, requireAdmin);

router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Quiz title is required'),
    body('duration').isInt({ min: 1 }).withMessage('Duration must be at least 1 minute'),
  ],
  validate,
  createQuiz
);

router.get('/', getQuizzes);
router.get('/:id', getQuizById);
router.put('/:id', updateQuiz);
router.delete('/:id', deleteQuiz);
router.patch('/:id/publish', publishQuiz);
router.patch('/:id/close', closeQuiz);
router.post('/:id/assign', assignStudents);

module.exports = router;
