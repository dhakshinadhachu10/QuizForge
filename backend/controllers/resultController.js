const Attempt = require('../models/Attempt');
const Question = require('../models/Question');
const { sendSuccess, sendError } = require('../utils/responseHandler');

/**
 * Admin: Get All Results / Filtered
 * GET /api/results
 */
const getAllResults = async (req, res) => {
  try {
    const { quizId, studentId, status } = req.query;
    const query = {};

    if (quizId) query.quizId = quizId;
    if (studentId) query.studentId = studentId;
    if (status) query.status = status;
    else query.status = { $ne: 'in-progress' }; // default completed

    const attempts = await Attempt.find(query)
      .populate('studentId', 'name email')
      .populate('quizId', 'title duration totalMarks')
      .sort({ submittedAt: -1 });

    return sendSuccess(res, 200, 'Results fetched successfully', { attempts });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch results', error.message);
  }
};

/**
 * Get Single Attempt Result Details (With Question Breakdown)
 * GET /api/results/:id
 */
const getResultById = async (req, res) => {
  try {
    const attempt = await Attempt.findById(req.params.id)
      .populate('studentId', 'name email')
      .populate('quizId', 'title description duration totalMarks');

    if (!attempt) {
      return sendError(res, 404, 'Result attempt record not found.');
    }

    // Authorization check: User must be admin OR owner student
    if (req.user.role === 'student' && attempt.studentId._id.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'Forbidden. You do not have access to view this result.');
    }

    // Fetch questions to render details with correct/incorrect indicators
    const questions = await Question.find({ quizId: attempt.quizId._id }).sort({ order: 1 });

    const questionMap = new Map();
    questions.forEach((q) => {
      questionMap.set(q._id.toString(), q);
    });

    const detailedAnswers = attempt.answers.map((ans) => {
      const q = questionMap.get(ans.questionId.toString());
      return {
        questionId: ans.questionId,
        questionText: q ? q.questionText : 'Question Removed',
        options: q ? q.options : [],
        correctAnswer: q ? q.correctAnswer : '',
        selectedAnswer: ans.selectedAnswer,
        isCorrect: ans.isCorrect,
        marksObtained: ans.marksObtained,
        maxMarks: q ? q.marks : 1,
      };
    });

    return sendSuccess(res, 200, 'Result details fetched', {
      result: {
        attemptId: attempt._id,
        student: attempt.studentId,
        quiz: attempt.quizId,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        totalMarks: attempt.totalMarks,
        obtainedMarks: attempt.obtainedMarks,
        percentage: attempt.percentage,
        status: attempt.status,
        answers: detailedAnswers,
      },
    });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch result breakdown', error.message);
  }
};

/**
 * Student: Get My Result History
 * GET /api/results/my-results
 */
const getMyResults = async (req, res) => {
  try {
    const studentId = req.user._id;

    const attempts = await Attempt.find({
      studentId,
      status: { $in: ['submitted', 'auto-submitted'] },
    })
      .populate('quizId', 'title totalMarks duration')
      .sort({ submittedAt: -1 });

    return sendSuccess(res, 200, 'Student result history fetched', { attempts });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch result history', error.message);
  }
};

module.exports = {
  getAllResults,
  getResultById,
  getMyResults,
};
