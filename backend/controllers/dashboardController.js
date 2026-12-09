const User = require('../models/User');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const { sendSuccess, sendError } = require('../utils/responseHandler');

/**
 * Admin Dashboard Aggregated Statistics
 * GET /api/dashboard/stats
 */
const getAdminStats = async (req, res) => {
  try {
    const [
      totalStudents,
      activeStudents,
      totalQuizzes,
      publishedQuizzes,
      totalQuestions,
      totalAttempts,
      avgScoreResult,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'student', isActive: true }),
      Quiz.countDocuments(),
      Quiz.countDocuments({ status: 'published' }),
      Question.countDocuments(),
      Attempt.countDocuments({ status: { $in: ['submitted', 'auto-submitted'] } }),
      Attempt.aggregate([
        { $match: { status: { $in: ['submitted', 'auto-submitted'] } } },
        { $group: { _id: null, avgPercentage: { $avg: '$percentage' } } },
      ]),
    ]);

    const averageScore =
      avgScoreResult.length > 0 ? Math.round(avgScoreResult[0].avgPercentage * 10) / 10 : 0;

    return sendSuccess(res, 200, 'Admin metrics fetched successfully', {
      totalStudents,
      activeStudents,
      totalQuizzes,
      publishedQuizzes,
      totalQuestions,
      totalAttempts,
      averageScore,
    });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch admin metrics', error.message);
  }
};

module.exports = {
  getAdminStats,
};
