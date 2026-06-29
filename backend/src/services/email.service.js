const nodemailer = require('nodemailer');

function createTransport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

async function sendPasswordReset(to, resetToken) {
  if (!process.env.SMTP_HOST) {
    console.warn('[Email] SMTP not configured — skipping password reset email');
    console.info('[Email] Reset token (dev):', resetToken);
    return;
  }
  const resetUrl = `${process.env.APP_URL || 'http://localhost:3000'}/reset-password.html?token=${resetToken}`;
  await createTransport().sendMail({
    from: process.env.EMAIL_FROM || '"Mathematical AI" <no-reply@mathematicalai.app>',
    to,
    subject: 'Reset your Mathematical AI password',
    html: `
      <div style="font-family:Inter,sans-serif;max-width:520px;margin:0 auto;background:#0D1526;color:#F1F5F9;border-radius:16px;overflow:hidden">
        <div style="background:linear-gradient(135deg,#6366F1,#8B5CF6);padding:32px;text-align:center">
          <div style="font-size:32px;font-weight:700;color:#fff">∑ Mathematical AI</div>
        </div>
        <div style="padding:32px">
          <h2 style="margin:0 0 16px;font-size:20px">Password reset request</h2>
          <p style="color:#94A3B8;line-height:1.6;margin-bottom:28px">
            We received a request to reset your password. Click the button below — this link expires in 15 minutes.
          </p>
          <a href="${resetUrl}" style="display:inline-block;background:linear-gradient(135deg,#6366F1,#8B5CF6);color:#fff;padding:14px 32px;border-radius:40px;text-decoration:none;font-weight:700;font-size:15px">
            Reset my password
          </a>
          <p style="color:#64748B;font-size:12px;margin-top:28px">
            If you didn't request this, you can safely ignore this email.
          </p>
        </div>
      </div>`,
  });
}

async function sendWelcome(to, name, studentId) {
  if (!process.env.SMTP_HOST) return;
  await createTransport().sendMail({
    from: process.env.EMAIL_FROM || '"Mathematical AI" <no-reply@mathematicalai.app>',
    to,
    subject: `Welcome to Mathematical AI, ${name}!`,
    html: `
      <div style="font-family:Inter,sans-serif;max-width:520px;margin:0 auto;background:#0D1526;color:#F1F5F9;border-radius:16px;overflow:hidden">
        <div style="background:linear-gradient(135deg,#6366F1,#8B5CF6);padding:32px;text-align:center">
          <div style="font-size:32px;font-weight:700;color:#fff">∑ Mathematical AI</div>
        </div>
        <div style="padding:32px">
          <h2 style="margin:0 0 12px">Welcome, ${name}! 🎉</h2>
          <p style="color:#94A3B8;line-height:1.6;margin-bottom:20px">Your account is ready. Here's your unique Student ID:</p>
          <div style="background:#131F35;border:1px solid #253650;border-radius:10px;padding:16px;text-align:center;font-family:monospace;font-size:20px;color:#06B6D4;letter-spacing:0.1em;margin-bottom:24px">
            ${studentId}
          </div>
          <a href="${process.env.APP_URL || 'http://localhost:3000'}/app.html" style="display:inline-block;background:linear-gradient(135deg,#6366F1,#8B5CF6);color:#fff;padding:14px 32px;border-radius:40px;text-decoration:none;font-weight:700;font-size:15px">
            Start learning
          </a>
        </div>
      </div>`,
  });
}

async function sendParentalConsent(parentEmail, childName, studentId) {
  if (!process.env.SMTP_HOST) return;
  const consentUrl = `${process.env.APP_URL || 'http://localhost:3000'}/consent.html?id=${studentId}`;
  await createTransport().sendMail({
    from: process.env.EMAIL_FROM || '"Mathematical AI" <no-reply@mathematicalai.app>',
    to: parentEmail,
    subject: `Parental consent required for ${childName}'s Mathematical AI account`,
    html: `
      <div style="font-family:Inter,sans-serif;max-width:520px;margin:0 auto;background:#0D1526;color:#F1F5F9;border-radius:16px;overflow:hidden">
        <div style="background:linear-gradient(135deg,#6366F1,#8B5CF6);padding:32px;text-align:center">
          <div style="font-size:28px;font-weight:700;color:#fff">∑ Mathematical AI</div>
        </div>
        <div style="padding:32px">
          <h2 style="margin:0 0 12px">Parental consent required</h2>
          <p style="color:#94A3B8;line-height:1.6;margin-bottom:20px">
            <strong style="color:#F1F5F9">${childName}</strong> has registered for Mathematical AI and indicated they are under 18.
            As their parent or guardian, your consent is required before they can access the platform.
          </p>
          <a href="${consentUrl}" style="display:inline-block;background:linear-gradient(135deg,#6366F1,#8B5CF6);color:#fff;padding:14px 32px;border-radius:40px;text-decoration:none;font-weight:700;font-size:15px">
            Review and give consent
          </a>
          <p style="color:#64748B;font-size:12px;margin-top:24px">
            Mathematical AI is an AI-powered mathematics tutoring platform. We take child safety seriously and comply with COPPA and GDPR.
          </p>
        </div>
      </div>`,
  });
}

module.exports = { sendPasswordReset, sendWelcome, sendParentalConsent };
