const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/responseHandler');

/**
 * Create Quiz
 * POST /api/quizzes
 */
const createQuiz = async (req, res) => {
  try {
    const { title, description, duration } = req.body;

    const quiz = await Quiz.create({
      title,
      description: description || '',
      duration: parseInt(duration, 10),
      createdBy: req.user._id,
      status: 'draft',
      totalMarks: 0,
      assignedStudents: [],
    });

    return sendSuccess(res, 201, 'Quiz created as draft', { quiz });
  } catch (error) {
    return sendError(res, 500, 'Failed to create quiz', error.message);
  }
};

/**
 * Get Quizzes
 * GET /api/quizzes
 */
const getQuizzes = async (req, res) => {
  try {
    const { search, status } = req.query;
    const query = {};

    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }

    if (status && ['draft', 'published', 'closed'].includes(status)) {
      query.status = status;
    }

    const quizzes = await Quiz.find(query)
      .populate('createdBy', 'name email')
      .populate('assignedStudents', 'name email')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Quizzes fetched successfully', { quizzes });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch quizzes', error.message);
  }
};

/**
 * Get Single Quiz
 * GET /api/quizzes/:id
 */
const getQuizById = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('assignedStudents', 'name email isActive');

    if (!quiz) {
      return sendError(res, 404, 'Quiz not found.');
    }

    const questionCount = await Question.countDocuments({ quizId: quiz._id });

    return sendSuccess(res, 200, 'Quiz details fetched', {
      quiz: {
        ...quiz.toObject(),
        questionCount,
      },
    });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch quiz', error.message);
  }
};

/**
 * Update Quiz
 * PUT /api/quizzes/:id
 */
const updateQuiz = async (req, res) => {
  try {
    const { title, description, duration } = req.body;
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return sendError(res, 404, 'Quiz not found.');
    }

    if (title) quiz.title = title;
    if (description !== undefined) quiz.description = description;
    if (duration) quiz.duration = parseInt(duration, 10);

    await quiz.save();
    return sendSuccess(res, 200, 'Quiz updated successfully', { quiz });
  } catch (error) {
    return sendError(res, 500, 'Failed to update quiz', error.message);
  }
};

/**
 * Delete Quiz
 * DELETE /api/quizzes/:id
 */
const deleteQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findByIdAndDelete(req.params.id);
    if (!quiz) {
      return sendError(res, 404, 'Quiz not found.');
    }

    // Clean up associated questions
    await Question.deleteMany({ quizId: req.params.id });

    return sendSuccess(res, 200, 'Quiz and its questions deleted successfully.');
  } catch (error) {
    return sendError(res, 500, 'Failed to delete quiz', error.message);
  }
};

/**
 * Publish Quiz (with validation rules)
 * PATCH /api/quizzes/:id/publish
 */
const publishQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return sendError(res, 404, 'Quiz not found.');
    }

    if (!quiz.title || quiz.title.trim() === '') {
      return sendError(res, 400, 'Publish validation failed: Quiz title is required.');
    }

    if (!quiz.duration || quiz.duration < 1) {
      return sendError(res, 400, 'Publish validation failed: Quiz duration must be greater than 0.');
    }

    const questions = await Question.find({ quizId: quiz._id });
    if (!questions || questions.length === 0) {
      return sendError(res, 400, 'Publish validation failed: Quiz must contain at least one question before publishing.');
    }

    // Validate each question
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.options || q.options.length !== 4) {
        return sendError(res, 400, `Publish validation failed: Question ${i + 1} must have exactly 4 options.`);
      }
      if (!q.correctAnswer || !q.options.includes(q.correctAnswer)) {
        return sendError(res, 400, `Publish validation failed: Question ${i + 1} correct answer must match one of its four options.`);
      }
    }

    // Recalculate total marks
    const totalMarks = questions.reduce((sum, q) => sum + (q.marks || 1), 0);
    quiz.totalMarks = totalMarks;
    quiz.status = 'published';
    await quiz.save();

    return sendSuccess(res, 200, 'Quiz published successfully!', { quiz });
  } catch (error) {
    return sendError(res, 500, 'Failed to publish quiz', error.message);
  }
};

/**
 * Close Quiz
 * PATCH /api/quizzes/:id/close
 */
const closeQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return sendError(res, 404, 'Quiz not found.');
    }

    quiz.status = 'closed';
    await quiz.save();

    return sendSuccess(res, 200, 'Quiz status set to closed.', { quiz });
  } catch (error) {
    return sendError(res, 500, 'Failed to close quiz', error.message);
  }
};

/**
 * Assign Students to Quiz
 * POST /api/quizzes/:id/assign
 */
const assignStudents = async (req, res) => {
  try {
    const { studentIds } = req.body;
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return sendError(res, 404, 'Quiz not found.');
    }

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return sendError(res, 400, 'Please select at least one student to assign.');
    }

    // Prevent duplicates
    const currentAssignedSet = new Set(quiz.assignedStudents.map((id) => id.toString()));
    studentIds.forEach((id) => currentAssignedSet.add(id.toString()));

    quiz.assignedStudents = Array.from(currentAssignedSet);
    await quiz.save();

    const updatedQuiz = await Quiz.findById(req.params.id).populate('assignedStudents', 'name email');

    return sendSuccess(res, 200, 'Students assigned to quiz successfully.', { quiz: updatedQuiz });
  } catch (error) {
    return sendError(res, 500, 'Failed to assign students to quiz', error.message);
  }
};

module.exports = {
  createQuiz,
  getQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
  publishQuiz,
  closeQuiz,
  assignStudents,
};
