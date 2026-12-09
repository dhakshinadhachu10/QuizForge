const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validateMiddleware');
const { authenticateUser, requireAdmin } = require('../middleware/authMiddleware');
const { sendInvitations } = require('../controllers/invitationController');

router.use(authenticateUser, requireAdmin);

router.post(
  '/send',
  [
    body('quizId').notEmpty().withMessage('Quiz ID is required'),
    body('studentIds').optional().isArray().withMessage('studentIds must be an array'),
    body('studentIds.*').optional().isString().withMessage('Each student ID must be a string'),
    body('recipients').optional().isArray().withMessage('recipients must be an array'),
    body('recipients.*.name').optional().isString().trim().notEmpty().withMessage('Recipient name is required'),
    body('recipients.*.email').optional().isEmail().withMessage('A valid recipient email is required'),
    body().custom((_, { req }) => {
      const hasIds = Array.isArray(req.body.studentIds) && req.body.studentIds.length > 0;
      const hasRecipients = Array.isArray(req.body.recipients) && req.body.recipients.length > 0;
      if (!hasIds && !hasRecipients) {
        throw new Error('Select at least one student or add a student name and email.');
      }
      return true;
    }),
  ],
  validate,
  sendInvitations
);

module.exports = router;
