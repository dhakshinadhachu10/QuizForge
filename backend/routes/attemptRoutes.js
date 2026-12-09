const express = require('express');
const router = express.Router();
const { authenticateUser, requireStudent } = require('../middleware/authMiddleware');
const {
  getAssignedQuizzes,
  startQuiz,
  getAttemptState,
  submitQuiz,
} = require('../controllers/attemptController');

// All attempt routes require Student role
router.use(authenticateUser, requireStudent);

router.get('/assigned', getAssignedQuizzes);
router.post('/start/:quizId', startQuiz);
router.get('/:attemptId', getAttemptState);
router.post('/:attemptId/submit', submitQuiz);

module.exports = router;
