const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const API_URL = 'http://localhost:5000/api';

async function runE2ETest() {
  console.log('==================================================');
  console.log('🧪 RUNNING QUIZFORGE END-TO-END VERIFICATION SUITE');
  console.log('==================================================\n');

  let adminCookie = '';
  let studentCookie = '';
  let studentId = '';
  let tempPassword = '';
  let quizId = '';
  let questionIds = [];
  let attemptId = '';

  const request = async (endpoint, method = 'GET', data = null, cookie = '') => {
    const headers = { 'Content-Type': 'application/json' };
    if (cookie) headers['Cookie'] = cookie;

    const options = { method, headers };
    if (data) options.body = JSON.stringify(data);

    const res = await fetch(`${API_URL}${endpoint}`, options);
    const json = await res.json();
    
    const setCookie = res.headers.get('set-cookie');
    return { status: res.status, json, setCookie };
  };

  try {
    // 1. Admin Login
    console.log('1. Admin Login...');
    const adminLoginRes = await request('/auth/admin/login', 'POST', {
      email: process.env.ADMIN_EMAIL || 'admin@quizforge.com',
      password: process.env.ADMIN_PASSWORD || 'Admin123!Secure',
    });
    if (!adminLoginRes.json.success) throw new Error(`Admin login failed: ${adminLoginRes.json.message}`);
    adminCookie = adminLoginRes.setCookie;
    console.log('   ✅ Admin logged in successfully.');

    // 2. Create Student
    console.log('2. Creating Student Account...');
    const createStudentRes = await request(
      '/students',
      'POST',
      { name: 'Alice Walker', email: 'alice.walker.e2e@quizforge.com' },
      adminCookie
    );
    if (!createStudentRes.json.success) throw new Error(`Student creation failed: ${createStudentRes.json.message}`);
    studentId = createStudentRes.json.data.student.id;
    console.log(`   ✅ Student created with ID: ${studentId}`);

    // Set temp password
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/quizforge');
    const User = require('../models/User');
    const studentUser = await User.findById(studentId).select('+password');
    studentUser.password = 'TempPass123!';
    await studentUser.save();
    tempPassword = 'TempPass123!';
    console.log('   ✅ Student temporary password set for automated flow test.');

    // 3. Create Quiz
    console.log('3. Creating Quiz...');
    const createQuizRes = await request(
      '/quizzes',
      'POST',
      { title: 'Node.js & MongoDB Masterclass Quiz', description: 'Comprehensive backend verification test', duration: 15 },
      adminCookie
    );
    if (!createQuizRes.json.success) throw new Error(`Quiz creation failed: ${createQuizRes.json.message}`);
    quizId = createQuizRes.json.data.quiz._id;
    console.log(`   ✅ Quiz created with ID: ${quizId}`);

    // 4. Add Questions to Quiz
    console.log('4. Adding 3 Questions to Quiz...');
    const q1Res = await request(
      '/questions',
      'POST',
      {
        quizId,
        questionText: 'Which Node.js module is used for session management?',
        options: ['express-session', 'cookie-parser', 'body-parser', 'cors'],
        correctAnswer: 'express-session',
        marks: 2,
      },
      adminCookie
    );
    const q2Res = await request(
      '/questions',
      'POST',
      {
        quizId,
        questionText: 'What type of database is MongoDB?',
        options: ['Relational SQL', 'Document NoSQL', 'Graph DB', 'Key-Value Memory'],
        correctAnswer: 'Document NoSQL',
        marks: 3,
      },
      adminCookie
    );
    const q3Res = await request(
      '/questions',
      'POST',
      {
        quizId,
        questionText: 'Which method hashes passwords securely in Node.js?',
        options: ['md5', 'sha1', 'bcryptjs', 'base64'],
        correctAnswer: 'bcryptjs',
        marks: 5,
      },
      adminCookie
    );
    if (!q1Res.json.success || !q2Res.json.success || !q3Res.json.success) throw new Error('Question creation failed');
    questionIds = [q1Res.json.data.question._id, q2Res.json.data.question._id, q3Res.json.data.question._id];
    console.log('   ✅ 3 Questions added (Total Marks: 10).');

    // 5. Publish Quiz
    console.log('5. Publishing Quiz...');
    const publishRes = await request(`/quizzes/${quizId}/publish`, 'PATCH', null, adminCookie);
    if (!publishRes.json.success) throw new Error(`Publish failed: ${publishRes.json.message}`);
    console.log('   ✅ Quiz published successfully.');

    // 6. Assign Quiz to Student
    console.log('6. Assigning Quiz to Student...');
    const assignRes = await request(`/quizzes/${quizId}/assign`, 'POST', { studentIds: [studentId] }, adminCookie);
    if (!assignRes.json.success) throw new Error(`Assignment failed: ${assignRes.json.message}`);
    console.log('   ✅ Student assigned.');

    // 7. Send Quiz Invitation Email
    console.log('7. Triggering Email Invitation...');
    const invRes = await request('/invitations/send', 'POST', { quizId, studentIds: [studentId] }, adminCookie);
    if (!invRes.json.success) throw new Error(`Invitation email failed: ${invRes.json.message}`);
    console.log('   ✅ Email invitation sent successfully.');

    // 8. Student Login
    console.log('8. Student Login (First Login Test)...');
    const studentLoginRes = await request('/auth/student/login', 'POST', {
      email: 'alice.walker.e2e@quizforge.com',
      password: tempPassword,
    });
    if (!studentLoginRes.json.success) throw new Error(`Student login failed: ${studentLoginRes.json.message}`);
    studentCookie = studentLoginRes.setCookie;
    console.log(`   ✅ Student logged in. isFirstLogin = ${studentLoginRes.json.data.user.isFirstLogin}`);

    // 9. Mandatory Password Change
    console.log('9. Changing First Login Password...');
    const pwdChangeRes = await request(
      '/auth/change-password',
      'POST',
      { newPassword: 'NewSecurePassword123!' },
      studentCookie
    );
    if (!pwdChangeRes.json.success) throw new Error(`Password change failed: ${pwdChangeRes.json.message}`);
    console.log('   ✅ Password updated. isFirstLogin reset to false.');

    // 10. Start Quiz
    console.log('10. Student Starting Quiz Attempt...');
    const startRes = await request(`/attempts/start/${quizId}`, 'POST', null, studentCookie);
    if (!startRes.json.success) throw new Error(`Start quiz failed: ${startRes.json.message}`);
    attemptId = startRes.json.data.attemptId;
    const questionsPayload = startRes.json.data.questions;
    
    // Security check: Verify no correctAnswer is in payload!
    const leakedAnswer = questionsPayload.some((q) => q.correctAnswer !== undefined);
    if (leakedAnswer) {
      throw new Error('SECURITY VIOLATION: correctAnswer leaked in student start quiz response!');
    }
    console.log('   ✅ Quiz started. Correct answer keys properly stripped from student API response.');

    // 11. Submit Answers (2 correct, 1 wrong)
    console.log('11. Submitting Quiz Answers (Q1: express-session [Correct], Q2: Document NoSQL [Correct], Q3: md5 [Wrong])...');
    const submitRes = await request(
      `/attempts/${attemptId}/submit`,
      'POST',
      {
        answers: [
          { questionId: questionIds[0], selectedAnswer: 'express-session' }, // 2 marks
          { questionId: questionIds[1], selectedAnswer: 'Document NoSQL' },  // 3 marks
          { questionId: questionIds[2], selectedAnswer: 'md5' },             // 0 marks
        ],
      },
      studentCookie
    );
    if (!submitRes.json.success) throw new Error(`Quiz submission failed: ${submitRes.json.message}`);

    const result = submitRes.json.data;
    console.log(`   ✅ Evaluation Completed! Obtained Marks: ${result.obtainedMarks} / ${result.totalMarks} (${result.percentage}%)`);
    if (result.obtainedMarks !== 5 || result.percentage !== 50) {
      throw new Error(`Evaluation calculation mismatch! Expected 5/10 (50%), got ${result.obtainedMarks}/${result.totalMarks} (${result.percentage}%)`);
    }

    // 12. Student View Score Result Breakdown
    console.log('12. Fetching Result Breakdown...');
    const getResultRes = await request(`/results/${attemptId}`, 'GET', null, studentCookie);
    if (!getResultRes.json.success) throw new Error(`Result fetch failed: ${getResultRes.json.message}`);
    console.log('   ✅ Detailed question breakdown fetched successfully.');

    // 13. Admin Analytics Check
    console.log('13. Admin Dashboard & Results Analytics Check...');
    const adminStatsRes = await request('/dashboard/stats', 'GET', null, adminCookie);
    if (!adminStatsRes.json.success) throw new Error('Admin stats failed');
    console.log(`   ✅ Admin Stats: Total Students: ${adminStatsRes.json.data.totalStudents}, Published Quizzes: ${adminStatsRes.json.data.publishedQuizzes}, Attempts: ${adminStatsRes.json.data.totalAttempts}, Avg Score: ${adminStatsRes.json.data.averageScore}%`);

    console.log('\n==================================================');
    console.log('🎉 ALL END-TO-END WORKFLOW & SECURITY TESTS PASSED!');
    console.log('==================================================\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('\n❌ E2E TEST FAILED:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

runE2ETest();
