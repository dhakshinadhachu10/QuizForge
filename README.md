<<<<<<< HEAD
# QuizForge — Enterprise Full-Stack Online Quiz & Assessment System

QuizForge is a production-grade, end-to-end full-stack online assessment management system built using Node.js, Express.js, MongoDB, Mongoose, Session Authentication (`express-session` with `connect-mongo`), Nodemailer, and Vanilla JavaScript with Bootstrap 5.

---

## 🌟 Key Features

### 🛡️ Admin Capabilities
* **System Dashboard**: Real-time aggregated statistics (total students, active students, total quizzes, published quizzes, question bank total, attempt count, average score percentage).
* **Student Management**: Register new students, auto-generate secure temporary passwords, hash credentials using `bcryptjs`, and send welcome emails with Nodemailer. Activate/deactivate accounts or delete students.
* **Quiz Management**: Create draft quizzes, define titles, descriptions, and duration limits. Enforce publishing validation (must have title, valid duration, at least 1 question with 4 non-empty options and a valid correct answer).
* **Question Bank**: Manage 4-option multiple choice questions, assign marks per question, set correct answer keys, and auto-recalculate total quiz marks.
* **Student Assignment & Invitations**: Assign published quizzes to individual or multiple students. Send professional HTML email invitations containing quiz instructions and direct portal links.
* **Results & Analytics**: Inspect student submission records, filter by quiz/student/status, and open detailed modal breakdowns showing questions, student choices, correct answers, and obtained marks.

### 🎓 Student Capabilities
* **Secure Authentication**: Log in via student credentials. Automatic detection of `isFirstLogin` forcing student password updates before accessing dashboard.
* **Student Dashboard**: Split view of assigned active/upcoming quizzes vs completed assessments with scores and percentage badges.
* **Timed Quiz Engine**: Server-synced countdown timer. Strip `correctAnswer` key from frontend question payloads to prevent inspection tampering. Real-time question palette with answered/unanswered indicators and direct navigation.
* **Automatic Server Evaluation**: Server-side comparison of student choices against database correct answer keys. Server-side timer validation and automatic submission when duration expires.
* **Result Breakdown & History**: View overall score, percentage, pass/fail result status, and detailed question breakdown immediately after submission or from the historical assessment ledger.

---

## 🛠️ Technology Stack

* **Backend**: Node.js, Express.js
* **Database**: MongoDB & Mongoose ORM
* **Session Store**: `express-session`, `connect-mongo`
* **Security & Utility**: `bcryptjs`, `cors`, `helmet`, `express-rate-limit`, `crypto`, `dotenv`
* **Email Engine**: Nodemailer (Production SMTP support with automatic Ethereal Email test account fallback)
* **Frontend**: HTML5, Vanilla JavaScript, CSS3, Bootstrap 5

---

## 📁 Project Structure

```
QuizForge/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── studentController.js
│   │   ├── quizController.js
│   │   ├── questionController.js
│   │   ├── attemptController.js
│   │   ├── resultController.js
│   │   ├── dashboardController.js
│   │   └── invitationController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── validateMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Quiz.js
│   │   ├── Question.js
│   │   └── Attempt.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── studentRoutes.js
│   │   ├── quizRoutes.js
│   │   ├── questionRoutes.js
│   │   ├── attemptRoutes.js
│   │   ├── resultRoutes.js
│   │   ├── dashboardRoutes.js
│   │   └── invitationRoutes.js
│   ├── services/
│   │   ├── emailService.js
│   │   └── evaluationService.js
│   ├── utils/
│   │   ├── passwordUtils.js
│   │   └── responseHandler.js
│   ├── scripts/
│   │   └── createAdmin.js
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   └── .env
├── frontend/
│   ├── admin/
│   │   ├── login.html
│   │   ├── dashboard.html
│   │   ├── students.html
│   │   ├── quizzes.html
│   │   ├── questions.html
│   │   ├── invitations.html
│   │   └── results.html
│   ├── student/
│   │   ├── login.html
│   │   ├── change-password.html
│   │   ├── dashboard.html
│   │   ├── quiz.html
│   │   ├── result.html
│   │   └── results.html
│   ├── css/
│   │   ├── main.css
│   │   └── student.css
│   ├── js/
│   │   ├── api.js
│   │   └── utils.js
│   └── index.html
├── README.md
└── .gitignore
```

---

## ⚡ Quick Start Guide

### 1. Prerequisites
* Node.js v18+
* MongoDB running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI.

### 2. Environment Configuration
Navigate to the `backend/` directory:
```bash
cd backend
```
Review or edit `.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/quizforge
SESSION_SECRET=quizforge_super_secret_session_key_2026_x987123

# Email SMTP Credentials (Optional - Ethereal test account used if left blank)
EMAIL_HOST=
EMAIL_PORT=587
EMAIL_USER=
EMAIL_PASSWORD=
EMAIL_FROM=QuizForge Assessment System <no-reply@quizforge.com>

# Initial Admin Credentials
ADMIN_NAME=System Administrator
ADMIN_EMAIL=admin@quizforge.com
ADMIN_PASSWORD=Admin123!Secure
```

### 3. Install Backend Dependencies
```bash
npm install
```

### 4. Create Initial Admin User
Run the automated seed script to generate the system administrator:
```bash
npm run seed:admin
```

Output:
```
==================================================
✅ Admin Account Created Successfully!
Name: System Administrator
Email: admin@quizforge.com
Role: admin
==================================================
```

### 5. Launch Server
```bash
npm start
```
The server will start listening at: `http://localhost:5000`

---

## 🚀 Usage Workflows

### Admin Workflow
1. Open `http://localhost:5000/admin/login.html` (or use the portal index at `http://localhost:5000`).
2. Log in with Admin credentials (`admin@quizforge.com` / `Admin123!Secure`).
3. **Dashboard**: Inspect real-time performance cards and recent submissions.
4. **Students**: Click `+ Add New Student`. Enter name and email. The system generates a temporary password and emails credentials.
5. **Quizzes**: Click `+ Create New Quiz`. Fill in title, description, and duration in minutes.
6. **Question Bank**: Select your created quiz and click `+ Add Question`. Add 4 choices and designate the correct answer.
7. **Publish Quiz**: Return to Quizzes tab and click `Publish`. The backend enforces validation checks before enabling status.
8. **Assign & Invite**: Click `Assign` to assign students or use `Send Invitations` to send email notifications.

### Student Workflow
1. Open `http://localhost:5000/student/login.html`.
2. Log in using the student email and temporary password provided in their email console/log.
3. **First Login**: Automically redirected to `change-password.html`. Set a new 8+ character password.
4. **Dashboard**: View assigned quizzes under **Available Quizzes**. Click `🚀 Start Quiz`.
5. **Taking Quiz**: Answer questions with radio options, monitor the server-synced countdown timer, navigate via Next/Previous or Question Palette.
6. **Submission**: Click `Submit Quiz` or let the timer auto-submit.
7. **Result View**: Instantly view score, percentage, pass/fail status, and question-by-question breakdown.

---

## 🔒 Security Practices Implemented

1. **Password Hashing**: Bcryptjs with salt factor 10. Passwords stripped from Mongoose `.toJSON()` outputs.
2. **Session Security**: Express sessions stored in MongoDB via `connect-mongo` with HTTPOnly and SameSite configurations.
3. **Server-Side Authority**: Frontend scores, timer values, user IDs, and correct answers are never trusted. All calculations occur strictly on the backend.
4. **Data Sanitization**: The endpoint sending questions to students (`POST /api/attempts/start/:quizId`) explicitly removes `correctAnswer` from response payloads to prevent browser inspection leaks.
5. **Duplicate Prevention**: Prevents double submissions or multiple completed attempts unless admin permissions reset them.
=======
# QuizForge
>>>>>>> a4570f6ae0feecf75788a8fe8f6e7fa45750b52c
