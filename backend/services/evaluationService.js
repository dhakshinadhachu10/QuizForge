const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const Quiz = require('../models/Quiz');

/**
 * Server-side evaluation of student quiz attempts
 */
const evaluateAttempt = async (attempt, submittedAnswers, isAutoSubmitted = false) => {
  // Fetch questions for this quiz
  const questions = await Question.find({ quizId: attempt.quizId });

  let totalMarks = 0;
  let obtainedMarks = 0;
  const processedAnswers = [];

  // Map submitted answers for fast lookup
  const answerMap = new Map();
  if (Array.isArray(submittedAnswers)) {
    submittedAnswers.forEach((ans) => {
      if (ans && ans.questionId) {
        answerMap.set(ans.questionId.toString(), ans.selectedAnswer || '');
      }
    });
  }

  questions.forEach((q) => {
    const qIdStr = q._id.toString();
    const selected = answerMap.get(qIdStr) || '';
    const qMarks = q.marks || 1;

    totalMarks += qMarks;

    const isCorrect = selected.trim() !== '' && selected.trim() === q.correctAnswer.trim();
    const marksObtained = isCorrect ? qMarks : 0;

    obtainedMarks += marksObtained;

    processedAnswers.push({
      questionId: q._id,
      selectedAnswer: selected,
      isCorrect,
      marksObtained,
    });
  });

  const percentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 100 * 100) / 100 : 0;

  attempt.answers = processedAnswers;
  attempt.totalMarks = totalMarks;
  attempt.obtainedMarks = obtainedMarks;
  attempt.percentage = percentage;
  attempt.submittedAt = new Date();
  attempt.status = isAutoSubmitted ? 'auto-submitted' : 'submitted';

  await attempt.save();
  return attempt;
};

module.exports = {
  evaluateAttempt,
};
