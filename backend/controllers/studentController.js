const User = require('../models/User');
const { generateTempPassword } = require('../utils/passwordUtils');
const { sendWelcomeEmail, getEmailStatus } = require('../services/emailService');
const { sendSuccess, sendError } = require('../utils/responseHandler');

/**
 * Create Student
 * POST /api/students
 */
const createStudent = async (req, res) => {
  try {
    const { name, email } = req.body;

    const normalizedEmail = String(email || '').trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return sendError(res, 409, 'An account with this email address already exists.');
    }

    const tempPassword = generateTempPassword(10);

    const student = await User.create({
      name: String(name || '').trim(),
      email: normalizedEmail,
      password: tempPassword,
      role: 'student',
      isActive: true,
      isFirstLogin: true,
    });

    // Asynchronously send welcome email with credentials
    const emailResult = await sendWelcomeEmail({
      name: student.name,
      email: student.email,
      tempPassword,
    });

    const smtp = getEmailStatus();
    let msg = 'Student created successfully. Credentials email sent to the student.';
    if (smtp.testMode) {
      msg = `Student created, but real email is NOT configured (EMAIL_* missing in backend/.env), so no real mail was delivered. Temporary password: ${tempPassword}`;
    } else if (!emailResult || !emailResult.ok) {
      msg = `Student created, but the welcome email could not be sent to ${student.email}. Reason: ${(emailResult && emailResult.error) || 'Unknown email error'}. Temporary password: ${tempPassword}`;
    }

    return sendSuccess(res, 201, msg, {
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        isActive: student.isActive,
        isFirstLogin: student.isFirstLogin,
        createdAt: student.createdAt,
      },
      emailSent: !!(emailResult && emailResult.ok && !smtp.testMode),
      emailError: emailResult && !emailResult.ok ? emailResult.error : null,
    });
  } catch (error) {
    return sendError(res, 500, 'Failed to create student', error.message);
  }
};

/**
 * Get Students List (with search & status filter)
 * GET /api/students
 */
const getStudents = async (req, res) => {
  try {
    const { search, status } = req.query;
    const query = { role: 'student' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    if (status === 'active') {
      query.isActive = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    }

    const students = await User.find(query).sort({ createdAt: -1 });
    return sendSuccess(res, 200, 'Students fetched successfully', { students });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch students', error.message);
  }
};

/**
 * Get Student by ID
 * GET /api/students/:id
 */
const getStudentById = async (req, res) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return sendError(res, 404, 'Student not found.');
    }
    return sendSuccess(res, 200, 'Student details fetched', { student });
  } catch (error) {
    return sendError(res, 500, 'Failed to fetch student', error.message);
  }
};

/**
 * Toggle Student Active Status
 * PATCH /api/students/:id/status
 */
const toggleStudentStatus = async (req, res) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return sendError(res, 404, 'Student not found.');
    }

    student.isActive = !student.isActive;
    await student.save();

    return sendSuccess(res, 200, `Student account ${student.isActive ? 'activated' : 'deactivated'} successfully.`, {
      student,
    });
  } catch (error) {
    return sendError(res, 500, 'Failed to update student status', error.message);
  }
};

/**
 * Delete Student
 * DELETE /api/students/:id
 */
const deleteStudent = async (req, res) => {
  try {
    const student = await User.findOneAndDelete({ _id: req.params.id, role: 'student' });
    if (!student) {
      return sendError(res, 404, 'Student not found.');
    }
    return sendSuccess(res, 200, 'Student account deleted successfully.');
  } catch (error) {
    return sendError(res, 500, 'Failed to delete student', error.message);
  }
};

module.exports = {
  createStudent,
  getStudents,
  getStudentById,
  toggleStudentStatus,
  deleteStudent,
};
