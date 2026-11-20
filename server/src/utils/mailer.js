const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const config = require('../config/env');

let transporter;
function getTransporter() {
  if (transporter) return transporter;
  if (config.mail.mode === 'smtp') {
    transporter = nodemailer.createTransport({
      host: config.mail.host,
      port: config.mail.port,
      secure: config.mail.secure,
      auth: config.mail.user ? { user: config.mail.user, pass: config.mail.pass } : undefined,
    });
  } else {
    // file mode: nothing is sent, each email is saved in server/outbox
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }
  return transporter;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function layout(title, bodyHtml) {
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1b2430">
  <h2 style="color:#0b3d6b">Encroach</h2><h3>${esc(title)}</h3>${bodyHtml}
  <p style="color:#6b7280;font-size:12px;margin-top:32px">This is an automated email from Encroach. Please do not reply.</p></div>`;
}

// Never throws: a mail problem must not break sign up or a decision. Returns true when sent/saved.
async function sendMail({ to, subject, html, text }) {
  try {
    const info = await getTransporter().sendMail({ from: config.mail.from, to, subject, html, text });
    if (config.mail.mode !== 'smtp') {
      const dir = path.resolve(__dirname, '../../outbox');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${Date.now()}-${to.replace(/[^a-z0-9@.]/gi, '_')}.json`), JSON.stringify(JSON.parse(info.message), null, 2));
    }
    return true;
  } catch (err) {
    console.error('Email failed:', err.message || err.code || err.errors?.map((e) => e.message || e.code).join(', ') || err);
    return false;
  }
}

const mails = {
  otp: (user, code, minutes) => sendMail({
    to: user.email,
    subject: `Your Encroach verification code: ${code}`,
    text: `Hi ${user.name}, your Encroach verification code is ${code}. It expires in ${minutes} minutes.`,
    html: layout('Verify your email', `<p>Hi ${esc(user.name)},</p><p>Your verification code is:</p>
      <p style="font-size:32px;letter-spacing:8px;font-weight:bold">${esc(code)}</p>
      <p>It expires in ${minutes} minutes. If you did not sign up, ignore this email.</p>`),
  }),
  signedUp: (user) => sendMail({
    to: user.email,
    subject: 'You have signed up on Encroach',
    text: `Hi ${user.name}, you have successfully signed up on Encroach. Sign in here: ${config.siteUrl}/signin`,
    html: layout('You have signed up on Encroach', `<p>Hi ${esc(user.name)},</p>
      <p>Your email is confirmed and your Encroach account is ready.</p>
      <p><a href="${config.siteUrl}/signin">Sign in to your profile</a></p>`),
  }),
  resetOtp: (user, code, minutes) => sendMail({
    to: user.email,
    subject: `Your Encroach password reset code: ${code}`,
    text: `Your password reset code is ${code}. It expires in ${minutes} minutes.`,
    html: layout('Reset your password', `<p>Hi ${esc(user.name)},</p><p>Your password reset code is:</p>
      <p style="font-size:32px;letter-spacing:8px;font-weight:bold">${esc(code)}</p>
      <p>It expires in ${minutes} minutes. If you did not ask for this, ignore this email.</p>`),
  }),
  adminCreated: (user, tempPassword) => sendMail({
    to: user.email,
    subject: 'Your Encroach admin account',
    text: `An admin account was created for you. Email: ${user.email} Temporary password: ${tempPassword}. You must change it when you first sign in. ${config.siteUrl}/signin`,
    html: layout('Your admin account is ready', `<p>Hi ${esc(user.name)},</p>
      <p>The super admin created an admin account for you.</p>
      <p>Email: <b>${esc(user.email)}</b><br>Temporary password: <b>${esc(tempPassword)}</b></p>
      <p>You must choose a new password the first time you sign in.</p>
      <p><a href="${config.siteUrl}/signin">Sign in</a></p>`),
  }),
  applicationReceived: (user, program) => sendMail({
    to: user.email,
    subject: `We received your application: ${program.title}`,
    text: `Hi ${user.name}, we received your application for ${program.title}. Please upload your certified ID copy and certified matric certificate so it can be reviewed.`,
    html: layout('Application received', `<p>Hi ${esc(user.name)},</p>
      <p>We received your application for <b>${esc(program.title)}</b>.</p>
      <p>Please upload your <b>certified ID copy</b> and <b>certified matric certificate</b> so it can be reviewed.</p>
      <p><a href="${config.siteUrl}/profile/applications">Open my applications</a></p>`),
  }),
  decision: (user, program, status, reason, comment) => {
    const accepted = status === 'accepted';
    const title = accepted ? `Good news: you were accepted for ${program.title}` : `Update on your application: ${program.title}`;
    return sendMail({
      to: user.email,
      subject: title,
      text: accepted
        ? `Hi ${user.name}, congratulations, your application for ${program.title} was accepted.${comment ? ' Note from the admin: ' + comment : ''}`
        : `Hi ${user.name}, your application for ${program.title} was not successful. Reason: ${reason}`,
      html: layout(accepted ? 'Application accepted' : 'Application not successful', accepted
        ? `<p>Hi ${esc(user.name)},</p><p>Congratulations! Your application for <b>${esc(program.title)}</b> was <b>accepted</b>.</p>${comment ? `<p>Note from the admin: ${esc(comment)}</p>` : ''}`
        : `<p>Hi ${esc(user.name)},</p><p>Thank you for applying for <b>${esc(program.title)}</b>. Unfortunately your application was <b>not successful</b>.</p>
           <p><b>Reason:</b> ${esc(reason)}</p>${comment ? `<p>Note from the admin: ${esc(comment)}</p>` : ''}
           <p>You are welcome to apply for other programmes that you qualify for.</p>`),
    });
  },
};

module.exports = { sendMail, mails };
