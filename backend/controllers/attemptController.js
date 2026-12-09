const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const { evaluateAttempt } = require('../services/evaluationService');
const { sendSuccess, sendError } = require('../utils/responseHandler');

/**
 * Get Quizzes Assigned to Current Student (Available & Completed)
 * GET /api/attempts/assigned
 */
const getAssignedQuizzes = async (req, res) => {
  try {
    const studentId = req.user._id;

    // Find all published quizzes where assignedStudents contains studentId
    const quizzes = await Quiz.find({
      status: 'published',
      assignedStudents: studentId,
    }).sort({ createdAt: -1 });

    // Fetch all student attempts
    const attempts = await Attempt.find({ studentId });
    const attemptMap = new Map();
    attempts.forEach((att) => {
      attemptMap.set(att.quizId.toString(), att);
    });

    const availableQuizzes = [];
    const completedQuizzes = [];

    for (const quiz of quizzes) {
      const qIdStr = quiz._id.toString();
      const questionCount = await Question.countDocuments({ quizId: quiz._id });
      const att = attemptMap.get(qIdStr);

      const quizData = {
        id: quiz._id,
        title: quiz.title,
        description: quiz.description,
        duration: quiz.duration,
        totalMarks: quiz.totalMarks,
        questionCount,
        status: quiz.status,
      };

      if (!att || att.status === 'in-progress') {
        availableQuizzes.push({
          ...quizData,
          attemptStatus: att ? att.status : 'not-started',
          attemptId: att ? att._id : null,
        });
      } else {
        completedQuizzes.push({
          ...quizData,
          attemptId: att._id,
          obtainedMarks: att.obtainedMarks,
          percentage: att.percentage,
          submittedAt: att.submittedAt,
          attemptStatus: att.status,
        });
      }
    }

    return sendSuccess(res, 200, 'Assigned quizzes fetched', {
      availableQuizzes,
      completedQuizzes,
    });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch assigned quizzes', error.message);
  }
};

/**
 * Start Quiz
 * POST /api/attempts/start/:quizId
 */
const startQuiz = async (req, res) => {
  try {
    const studentId = req.user._id;
    const quizId = req.params.quizId;

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return sendError(res, 404, 'Quiz not found.');
    }

    if (quiz.status !== 'published') {
      return sendError(res, 403, 'Quiz is not available for taking.');
    }

    const isAssigned = quiz.assignedStudents.some((id) => id.toString() === studentId.toString());
    if (!isAssigned) {
      return sendError(res, 403, 'You are not assigned to take this quiz.');
    }

    // Check for existing attempt
    let attempt = await Attempt.findOne({ studentId, quizId });

    if (attempt && attempt.status !== 'in-progress') {
      return sendError(res, 400, 'You have already completed this quiz attempt.', {
        attemptId: attempt._id,
      });
    }

    if (!attempt) {
      attempt = await Attempt.create({
        studentId,
        quizId,
        startedAt: new Date(),
        status: 'in-progress',
        answers: [],
      });
    }

    // Fetch questions and SANITIZE (Remove correctAnswer from payload)
    const questions = await Question.find({ quizId }).sort({ order: 1, createdAt: 1 });

    const sanitizedQuestions = questions.map((q, index) => ({
      id: q._id,
      questionText: q.questionText,
      options: q.options,
      marks: q.marks,
      order: q.order || index + 1,
    }));

    // Server timer calculation
    const elapsedSeconds = Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000);
    const totalDurationSeconds = quiz.duration * 60;
    const remainingSeconds = Math.max(0, totalDurationSeconds - elapsedSeconds);

    return sendSuccess(res, 200, 'Quiz started successfully', {
      attemptId: attempt._id,
      quiz: {
        id: quiz._id,
        title: quiz.title,
        description: quiz.description,
        durationMinutes: quiz.duration,
        totalMarks: quiz.totalMarks,
      },
      remainingSeconds,
      startedAt: attempt.startedAt,
      questions: sanitizedQuestions,
      savedAnswers: attempt.answers || [],
    });
  } catch (error) {
    return sendError(res, 500, 'Failed to start quiz attempt', error.message);
  }
};

/**
 * Get Attempt Details / Check Timer State
 * GET /api/attempts/:attemptId
 */
const getAttemptState = async (req, res) => {
  try {
    const studentId = req.user._id;
    const attempt = await Attempt.findOne({ _id: req.params.attemptId, studentId }).populate('quizId');

    if (!attempt) {
      return sendError(res, 404, 'Attempt record not found.');
    }

    const quiz = attempt.quizId;
    const elapsedSeconds = Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000);
    const totalDurationSeconds = quiz.duration * 60;
    const remainingSeconds = Math.max(0, totalDurationSeconds - elapsedSeconds);

    return sendSuccess(res, 200, 'Attempt state fetched', {
      attempt,
      remainingSeconds,
      isExpired: remainingSeconds <= 0,
    });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch attempt state', error.message);
  }
};

/**
 * Submit Quiz Attempt (Server-side Evaluation & Timer Check)
 * POST /api/attempts/:attemptId/submit
 */
const submitQuiz = async (req, res) => {
  try {
    const studentId = req.user._id;
    const { answers } = req.body; // Array of { questionId, selectedAnswer }

    const attempt = await Attempt.findById(req.params.attemptId);
    if (!attempt) {
      return sendError(res, 404, 'Attempt record not found.');
    }

    // Authorization check
    if (attempt.studentId.toString() !== studentId.toString()) {
      return sendError(res, 403, 'Forbidden. You do not own this quiz attempt.');
    }

    // Check duplicate submission
    if (attempt.status !== 'in-progress') {
      return sendError(res, 400, 'This attempt has already been submitted.');
    }

    const quiz = await Quiz.findById(attempt.quizId);
    if (!quiz) {
      return sendError(res, 404, 'Quiz not found.');
    }

    // Server-side timer validation (30 seconds grace period for network latency)
    const elapsedSeconds = Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000);
    const maxAllowedSeconds = quiz.duration * 60 + 30;
    const isAutoSubmitted = elapsedSeconds > maxAllowedSeconds;

    // Evaluate on backend server
    const evaluatedAttempt = await evaluateAttempt(attempt, answers, isAutoSubmitted);

    return sendSuccess(res, 200, 'Quiz attempt submitted and evaluated successfully!', {
      attemptId: evaluatedAttempt._id,
      status: evaluatedAttempt.status,
      totalMarks: evaluatedAttempt.totalMarks,
      obtainedMarks: evaluatedAttempt.obtainedMarks,
      percentage: evaluatedAttempt.percentage,
      submittedAt: evaluatedAttempt.submittedAt,
    });
  } catch (error) {
    return sendError(res, 500, 'Submission evaluation failed', error.message);
  }
};

module.exports = {
  getAssignedQuizzes,
  startQuiz,
  getAttemptState,
  submitQuiz,
};
