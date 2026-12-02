import axios from 'axios';

// Sends the password-reset email through Brevo's HTTPS API (SMTP is blocked on Render free).
// With no BREVO_API_KEY (local development) the link is printed to the console instead.
export async function sendPasswordResetEmail(user, resetLink) {
  const { BREVO_API_KEY, EMAIL_FROM, EMAIL_FROM_NAME } = process.env;

  if (!BREVO_API_KEY || !EMAIL_FROM) {
    console.log(`\n[DEV] Password reset link for ${user.email}:\n${resetLink}\n`);
    return;
  }

  await axios.post(
    'https://api.brevo.com/v3/smtp/email',
    {
      sender: { name: EMAIL_FROM_NAME || 'EduNest', email: EMAIL_FROM },
      to: [{ email: user.email, name: user.name }],
      subject: 'Reset your EduNest password',
      htmlContent: `
        <p>Hi ${escapeHtml(user.name)},</p>
        <p>We received a request to reset your EduNest password. This link works for 30 minutes:</p>
        <p><a href="${resetLink}">Reset my password</a></p>
        <p>If you did not ask for this, you can safely ignore this email.</p>`,
    },
    { headers: { 'api-key': BREVO_API_KEY, 'Content-Type': 'application/json' }, timeout: 15000 }
  );
}

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
