const Quiz = require('../models/Quiz');
const User = require('../models/User');
const { sendInvitationEmail, getEmailStatus } = require('../services/emailService');
const { sendSuccess, sendError } = require('../utils/responseHandler');

const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

/**
 * Send Email Invitations to Assigned Students
 * POST /api/invitations/send
 * Accepts either:
 *  - studentIds: [existing student ids]
 *  - recipients: [{ name, email }] (manual add by admin)
 *  - or both
 */
const sendInvitations = async (req, res) => {
  try {
    const { quizId, studentIds = [], recipients = [] } = req.body;

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return sendError(res, 404, 'Quiz not found.');
    }

    if (quiz.status !== 'published') {
      return sendError(res, 400, 'Invitations can only be sent for published quizzes.');
    }

    const hasStudentIds = Array.isArray(studentIds) && studentIds.length > 0;
    const hasRecipients = Array.isArray(recipients) && recipients.length > 0;
    if (!hasStudentIds && !hasRecipients) {
      return sendError(res, 400, 'Please select at least one student or add a student name and email to send an invitation.');
    }

    // Collect recipients from DB selection
    const targets = [];
    const seen = new Set();

    if (hasStudentIds) {
      const students = await User.find({ _id: { $in: studentIds }, role: 'student', isActive: true });
      for (const st of students) {
        const email = String(st.email || '').trim().toLowerCase();
        if (!email || seen.has(email)) continue;
        seen.add(email);
        targets.push({
          name: st.name,
          email,
          studentId: st._id,
        });
      }
    }

    // Collect manually added recipients (admin can add student name + email)
    const invalidManual = [];
    if (hasRecipients) {
      for (const r of recipients) {
        const name = String((r && r.name) || '').trim();
        const email = String((r && r.email) || '').trim().toLowerCase();
        if (!name || !isValidEmail(email)) {
          invalidManual.push({ name, email, reason: 'Valid student name and email are required.' });
          continue;
        }
        if (seen.has(email)) continue;
        seen.add(email);

        // If this email belongs to an existing active student, link it
        const existing = await User.findOne({ email, role: 'student', isActive: true });
        targets.push({
          name: name || (existing ? existing.name : email),
          email,
          studentId: existing ? existing._id : null,
        });
      }
    }

    if (invalidManual.length > 0) {
      return sendError(res, 400, 'One or more manually added student details are invalid.', invalidManual);
    }

    if (targets.length === 0) {
      return sendError(res, 404, 'No valid student recipients found. Please check the selected students or the entered name/email.');
    }

    // Assign registered students to quiz if not already assigned
    const currentAssigned = new Set(quiz.assignedStudents.map((id) => id.toString()));
    let assignedAdded = 0;
    for (const t of targets) {
      if (t.studentId) {
        const key = t.studentId.toString();
        if (!currentAssigned.has(key)) {
          currentAssigned.add(key);
          assignedAdded++;
        }
      }
    }
    quiz.assignedStudents = Array.from(currentAssigned);
    await quiz.save();

    // Trigger email sending
    let sentCount = 0;
    const failed = [];
    for (const target of targets) {
      const result = await sendInvitationEmail({
        name: target.name,
        email: target.email,
        quizTitle: quiz.title,
        duration: quiz.duration,
        description: quiz.description,
      });
      if (result && result.ok) {
        sentCount++;
      } else {
        failed.push({
          name: target.name,
          email: target.email,
          reason: (result && result.error) || 'Email delivery failed.',
        });
      }
    }

    if (getEmailStatus().testMode) {
      return sendError(
        res,
        400,
        'Email is not configured (EMAIL_* in backend/.env is missing), so no real emails were delivered. Registered students were assigned to the quiz. Configure real SMTP settings and try again.',
        { sentCount, totalSelected: targets.length, failed }
      );
    }

    if (sentCount === 0) {
      return sendError(
        res,
        502,
        'Email could not be sent to the student. Check SMTP settings in backend/.env (Gmail requires an App Password), make sure the student email is correct, and try again.',
        { sentCount, totalSelected: targets.length, failed }
      );
    }

    const message = failed.length > 0
      ? `Sent ${sentCount} of ${targets.length} quiz invitation emails. Some emails could not be delivered.`
      : `Sent ${sentCount} quiz invitation email${sentCount === 1 ? '' : 's'} successfully.`;

    return sendSuccess(res, 200, message, {
      sentCount,
      totalSelected: targets.length,
      failed,
      assignedAdded,
    });
  } catch (error) {
    return sendError(res, 500, 'Failed to send invitations', error.message);
  }
};

module.exports = {
  sendInvitations,
};
