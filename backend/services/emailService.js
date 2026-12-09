
const nodemailer = require('nodemailer');

let transporter = null;
let lastInitError = null;

// Check SMTP configuration
const isRealSmtpConfigured = () =>
  Boolean(
    process.env.EMAIL_USER &&
    process.env.EMAIL_PASSWORD &&
    (process.env.EMAIL_HOST || process.env.EMAIL_SERVICE)
  );

// Initialize Nodemailer
const getTransporter = async () => {
  if (transporter) return transporter;

  if (!isRealSmtpConfigured()) {
    lastInitError = 'SMTP credentials are missing in .env';
    console.error('[Email Service]', lastInitError);
    return null;
  }

  const port = parseInt(process.env.EMAIL_PORT, 10) || 587;

  const auth = {
    user: process.env.EMAIL_USER.trim(),
    pass: process.env.EMAIL_PASSWORD.replace(/\s+/g, ''),
  };

  const options = process.env.EMAIL_HOST
    ? {
        host: process.env.EMAIL_HOST.trim(),
        port,
        secure: port === 465,
        auth,
      }
    : {
        service: process.env.EMAIL_SERVICE.trim(),
        auth,
      };

  const candidate = nodemailer.createTransport({
    ...options,
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });

  try {
    await candidate.verify();

    transporter = candidate;
    lastInitError = null;

    console.log('[Email Service] Gmail SMTP connected successfully.');

    return transporter;

  } catch (error) {
    lastInitError = error.message;

    console.error('[Email Service] SMTP Login Failed:', error.message);
    console.error(
      '[Email Service] Check EMAIL_USER and EMAIL_PASSWORD. Gmail requires an App Password.'
    );

    return null;
  }
};

// Email sender
const emailFrom = () => {
  return process.env.EMAIL_FROM?.trim() ||
    `QuizForge <${process.env.EMAIL_USER.trim()}>`;
};

// Student login URL
const getLoginUrl = () =>
  process.env.STUDENT_LOGIN_URL ||
  `${process.env.APP_URL || `http://localhost:${process.env.PORT || 5000}`}/student/login.html`;

// Email status
const getEmailStatus = () => ({
  configured: isRealSmtpConfigured(),
  testMode: false,
  lastInitError,
});

// Send Welcome Email
const sendWelcomeEmail = async ({ name, email, tempPassword }) => {
  try {
    const mailTransporter = await getTransporter();

    if (!mailTransporter) {
      return {
        ok: false,
        error: lastInitError || 'Email service unavailable',
      };
    }

    const htmlContent = `
      <div style="font-family: Arial; max-width: 600px; margin: auto; padding: 20px;">
        <h2 style="color: #4f46e5; text-align: center;">
          Welcome to QuizForge!
        </h2>

        <p>Hello <strong>${name}</strong>,</p>

        <p>Your QuizForge student account has been created successfully.</p>

        <div style="background: #f8fafc; padding: 15px;">
          <p><strong>Account Email:</strong> ${email}</p>

          <p>
            <strong>Temporary Password:</strong>
            ${tempPassword}
          </p>
        </div>

        <p style="color: red;">
          You must change your password during your first login.
        </p>

        <a href="${getLoginUrl()}"
           style="background: #4f46e5; color: white; padding: 12px 24px; text-decoration: none;">
           Login to QuizForge
        </a>
      </div>
    `;

    const info = await mailTransporter.sendMail({
      from: emailFrom(),
      to: email,
      subject: 'Welcome to QuizForge - Student Account Credentials',
      html: htmlContent,
    });

    console.log(`[Email Sent] Welcome email sent to ${email}`);
    console.log('Message ID:', info.messageId);

    return {
      ok: true,
      messageId: info.messageId,
    };

  } catch (error) {
    console.error('[Email Error]', error.message);

    return {
      ok: false,
      error: error.message,
    };
  }
};

// Send Quiz Invitation Email
const sendInvitationEmail = async ({
  name,
  email,
  quizTitle,
  duration,
  description,
}) => {
  try {
    const mailTransporter = await getTransporter();

    if (!mailTransporter) {
      return {
        ok: false,
        error: lastInitError || 'Email service unavailable',
      };
    }

    const htmlContent = `
      <div style="font-family: Arial; max-width: 600px; margin: auto; padding: 20px;">

        <h2 style="color: #4f46e5;">
          New Quiz Invitation
        </h2>

        <p>Hello <strong>${name}</strong>,</p>

        <p>You have been assigned a new QuizForge assessment.</p>

        <h3>${quizTitle}</h3>

        <p>${description || 'No additional instructions provided.'}</p>

        <p><strong>Duration:</strong> ${duration} Minutes</p>

        <a href="${getLoginUrl()}"
           style="background: #10b981; color: white; padding: 12px 24px; text-decoration: none;">
           Go to Student Portal
        </a>

      </div>
    `;

    const info = await mailTransporter.sendMail({
      from: emailFrom(),
      to: email,
      subject: `Quiz Invitation: ${quizTitle}`,
      html: htmlContent,
    });

    console.log(`[Email Sent] Invitation sent to ${email}`);

    return {
      ok: true,
      messageId: info.messageId,
    };

  } catch (error) {
    console.error('[Email Error]', error.message);

    return {
      ok: false,
      error: error.message,
    };
  }
};

module.exports = {
  getEmailStatus,
  sendWelcomeEmail,
  sendInvitationEmail,
};