const Question = require('../models/Question');
const Quiz = require('../models/Quiz');
const { sendSuccess, sendError } = require('../utils/responseHandler');

/**
 * Add Question to Quiz
 * POST /api/questions
 */
const createQuestion = async (req, res) => {
  try {
    const { quizId, questionText, options, correctAnswer, marks, order } = req.body;

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return sendError(res, 404, 'Associated quiz not found.');
    }

    if (!Array.isArray(options) || options.length !== 4) {
      return sendError(res, 400, 'Each question must have exactly 4 options.');
    }

    const trimmedOptions = options.map((opt) => opt.trim());
    if (trimmedOptions.some((opt) => opt === '')) {
      return sendError(res, 400, 'All 4 options must be non-empty strings.');
    }

    if (!trimmedOptions.includes(correctAnswer.trim())) {
      return sendError(res, 400, 'Correct answer must be one of the four provided options.');
    }

    const maxOrderDoc = await Question.findOne({ quizId }).sort({ order: -1 });
    const nextOrder = order !== undefined ? order : maxOrderDoc ? maxOrderDoc.order + 1 : 1;

    const question = await Question.create({
      quizId,
      questionText,
      options: trimmedOptions,
      correctAnswer: correctAnswer.trim(),
      marks: parseInt(marks, 10) || 1,
      order: nextOrder,
    });

    // Update Quiz totalMarks
    const allQuestions = await Question.find({ quizId });
    quiz.totalMarks = allQuestions.reduce((sum, q) => sum + (q.marks || 1), 0);
    await quiz.save();

    return sendSuccess(res, 201, 'Question added successfully', { question });
  } catch (error) {
    return sendError(res, 500, 'Failed to add question', error.message);
  }
};

/**
 * Get Questions for a Quiz
 * GET /api/questions/quiz/:quizId
 */
const getQuestionsByQuiz = async (req, res) => {
  try {
    const questions = await Question.find({ quizId: req.params.quizId }).sort({ order: 1, createdAt: 1 });
    return sendSuccess(res, 200, 'Questions fetched successfully', { questions });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch questions', error.message);
  }
};

/**
 * Update Question
 * PUT /api/questions/:id
 */
const updateQuestion = async (req, res) => {
  try {
    const { questionText, options, correctAnswer, marks, order } = req.body;

    const question = await Question.findById(req.params.id);
    if (!question) {
      return sendError(res, 404, 'Question not found.');
    }

    if (questionText) question.questionText = questionText;
    if (marks) question.marks = parseInt(marks, 10);
    if (order !== undefined) question.order = order;

    if (options) {
      if (!Array.isArray(options) || options.length !== 4) {
        return sendError(res, 400, 'Each question must have exactly 4 options.');
      }
      const trimmed = options.map((o) => o.trim());
      if (trimmed.some((o) => o === '')) {
        return sendError(res, 400, 'All 4 options must be non-empty strings.');
      }
      question.options = trimmed;
    }

    if (correctAnswer) {
      const finalOptions = question.options;
      if (!finalOptions.includes(correctAnswer.trim())) {
        return sendError(res, 400, 'Correct answer must match one of the four options.');
      }
      question.correctAnswer = correctAnswer.trim();
    }

    await question.save();

    // Recalculate Quiz totalMarks
    const quiz = await Quiz.findById(question.quizId);
    if (quiz) {
      const allQuestions = await Question.find({ quizId: quiz._id });
      quiz.totalMarks = allQuestions.reduce((sum, q) => sum + (q.marks || 1), 0);
      await quiz.save();
    }

    return sendSuccess(res, 200, 'Question updated successfully', { question });
  } catch (error) {
    return sendError(res, 500, 'Failed to update question', error.message);
  }
};

/**
 * Delete Question
 * DELETE /api/questions/:id
 */
const deleteQuestion = async (req, res) => {
  try {
    const question = await Question.findByIdAndDelete(req.params.id);
    if (!question) {
      return sendError(res, 404, 'Question not found.');
    }

    // Recalculate Quiz totalMarks
    const quiz = await Quiz.findById(question.quizId);
    if (quiz) {
      const allQuestions = await Question.find({ quizId: quiz._id });
      quiz.totalMarks = allQuestions.reduce((sum, q) => sum + (q.marks || 1), 0);
      await quiz.save();
    }

    return sendSuccess(res, 200, 'Question deleted successfully.');
  } catch (error) {
    return sendError(res, 500, 'Failed to delete question', error.message);
  }
};

/**
 * Reorder Questions
 * POST /api/questions/reorder
 */
const reorderQuestions = async (req, res) => {
  try {
    const { questionOrders } = req.body; // Array of { id, order }

    if (!Array.isArray(questionOrders)) {
      return sendError(res, 400, 'questionOrders array is required');
    }

    const updates = questionOrders.map((item) =>
      Question.findByIdAndUpdate(item.id, { order: item.order })
    );

    await Promise.all(updates);
    return sendSuccess(res, 200, 'Questions reordered successfully.');
  } catch (error) {
    return sendError(res, 500, 'Failed to reorder questions', error.message);
  }
};

module.exports = {
  createQuestion,
  getQuestionsByQuiz,
  updateQuestion,
  deleteQuestion,
  reorderQuestions,
};
