const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validateMiddleware');
const { authenticateUser, requireAdmin } = require('../middleware/authMiddleware');
const {
  createQuestion,
  getQuestionsByQuiz,
  updateQuestion,
  deleteQuestion,
  reorderQuestions,
} = require('../controllers/questionController');

// Admin Auth
router.use(authenticateUser, requireAdmin);

router.post(
  '/',
  [
    body('quizId').notEmpty().withMessage('Quiz ID is required'),
    body('questionText').trim().notEmpty().withMessage('Question text is required'),
    body('options').isArray({ min: 4, max: 4 }).withMessage('Exactly 4 options are required'),
    body('correctAnswer').trim().notEmpty().withMessage('Correct answer is required'),
  ],
  validate,
  createQuestion
);

router.get('/quiz/:quizId', getQuestionsByQuiz);
router.put('/:id', updateQuestion);
router.delete('/:id', deleteQuestion);
router.post('/reorder', reorderQuestions);

module.exports = router;
