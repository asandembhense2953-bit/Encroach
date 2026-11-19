const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const db = require('../config/db');
const validate = require('../middleware/validate');
const { signToken, requireAuth } = require('../middleware/auth');
const { auth: authLimiter } = require('../middleware/rateLimits');
const { HttpError, asyncHandler } = require('../utils/httpError');
const { issueOtp, checkOtp, OTP_MINUTES } = require('../utils/otp');
const { mails } = require('../utils/mailer');
const { userView } = require('../utils/userView');

const router = express.Router();
router.use(authLimiter);

const BCRYPT_ROUNDS = 12;
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS); // keeps timing the same for unknown emails

const email = z.string().trim().toLowerCase().email('Enter a valid email').max(150);
const password = z.string().min(8, 'At least 8 characters').max(72)
  .regex(/[a-z]/, 'Add a lowercase letter').regex(/[A-Z]/, 'Add a capital letter').regex(/\d/, 'Add a number');
const code = z.string().trim().regex(/^\d{6}$/, 'Enter the 6 digit code');
const cellphone = z.string().trim().regex(/^(\+27|0)\d{9}$/, 'Use a South African number, e.g. 0821234567');

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(100),
  surname: z.string().trim().min(2, 'Enter your surname').max(100),
  email,
  cellphone,
  address: z.string().trim().max(255).optional().default(''),
  password,
});

const findUser = (e) =>
  db.one('SELECT u.*, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = ?', [e]);

// ---- Sign up: saves the user (unverified) and emails a 6 digit OTP ----
router.post('/signup', validate(signupSchema), asyncHandler(async (req, res) => {
  const d = req.body;
  const hashed = await bcrypt.hash(d.password, BCRYPT_ROUNDS);
  const existing = await findUser(d.email);
  let userId;
  if (existing) {
    if (existing.email_verified) throw new HttpError(409, 'An account with this email already exists. Sign in instead.', 'EMAIL_TAKEN');
    // earlier sign up was never verified: let them try again with the new details
    await db.query('UPDATE users SET name=?, surname=?, cellphone=?, address=?, password_hash=? WHERE id=?',
      [d.name, d.surname, d.cellphone, d.address || null, hashed, existing.id]);
    userId = existing.id;
  } else {
    const result = await db.query(
      `INSERT INTO users (name, surname, email, cellphone, address, password_hash, role_id)
       VALUES (?, ?, ?, ?, ?, ?, (SELECT id FROM roles WHERE name = 'user'))`,
      [d.name, d.surname, d.email, d.cellphone, d.address || null, hashed]
    );
    userId = result.insertId;
  }
  const otp = await issueOtp(userId, 'signup');
  const sent = await mails.otp({ name: d.name, email: d.email }, otp, OTP_MINUTES);
  res.status(201).json({ message: 'We sent a 6 digit code to your email', email: d.email, emailSent: sent });
}));

// ---- Verify OTP: confirms the email, sends the "you have signed up" email, signs the user in ----
router.post('/verify-otp', validate(z.object({ email, code })), asyncHandler(async (req, res) => {
  const user = await findUser(req.body.email);
  if (!user) throw new HttpError(400, 'That code is not correct', 'OTP_WRONG');
  if (user.email_verified) throw new HttpError(409, 'This email is already verified. Sign in.', 'ALREADY_VERIFIED');
  await checkOtp(user.id, 'signup', req.body.code);
  await db.query('UPDATE users SET email_verified = 1, last_login_at = UTC_TIMESTAMP() WHERE id = ?', [user.id]);
  mails.signedUp(user); // confirmation email: "you have signed up on Encroach"
  res.json({ message: 'Email verified', token: signToken(user), user: userView(user) });
}));

router.post('/resend-otp', validate(z.object({ email })), asyncHandler(async (req, res) => {
  const user = await findUser(req.body.email);
  if (user && !user.email_verified) {
    const otp = await issueOtp(user.id, 'signup');
    await mails.otp(user, otp, OTP_MINUTES);
  }
  // same answer whether or not the email exists
  res.json({ message: 'If this email needs verifying, a new code was sent' });
}));

// ---- Sign in (students, admins and the super admin all use this) ----
router.post('/signin', validate(z.object({ email, password: z.string().min(1).max(72) })), asyncHandler(async (req, res) => {
  const user = await findUser(req.body.email);
  const ok = await bcrypt.compare(req.body.password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'Email or password is not correct', 'BAD_CREDENTIALS');
  if (!user.is_active) throw new HttpError(403, 'This account has been switched off. Contact an admin.', 'INACTIVE');
  if (!user.email_verified) {
    try { await mails.otp(user, await issueOtp(user.id, 'signup'), OTP_MINUTES); } catch { /* cooldown: older code still valid */ }
    throw new HttpError(403, 'Please verify your email with the 6 digit code we sent you', 'EMAIL_NOT_VERIFIED', { email: user.email });
  }
  await db.query('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?', [user.id]);
  res.json({
    token: signToken(user),
    user: userView(user),
    // admins and the super admin go to the dashboard, everyone else to their profile
    redirect: user.role === 'user' ? '/profile' : '/admin',
  });
}));

// ---- Forgot password (OTP by email) ----
router.post('/forgot-password', validate(z.object({ email })), asyncHandler(async (req, res) => {
  const user = await findUser(req.body.email);
  if (user && user.is_active) {
    try { await mails.resetOtp(user, await issueOtp(user.id, 'reset'), OTP_MINUTES); } catch { /* cooldown */ }
  }
  res.json({ message: 'If that email has an account, we sent a 6 digit code' });
}));

router.post('/reset-password', validate(z.object({ email, code, password })), asyncHandler(async (req, res) => {
  const user = await findUser(req.body.email);
  if (!user) throw new HttpError(400, 'That code is not correct', 'OTP_WRONG');
  await checkOtp(user.id, 'reset', req.body.code);
  const hashed = await bcrypt.hash(req.body.password, BCRYPT_ROUNDS);
  await db.query('UPDATE users SET password_hash = ?, must_change_password = 0, email_verified = 1 WHERE id = ?', [hashed, user.id]);
  res.json({ message: 'Password changed. You can sign in now.' });
}));

router.post('/change-password', requireAuth,
  validate(z.object({ currentPassword: z.string().min(1).max(72), newPassword: password })),
  asyncHandler(async (req, res) => {
    const user = await db.one('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    if (!(await bcrypt.compare(req.body.currentPassword, user.password_hash))) {
      throw new HttpError(400, 'Your current password is not correct', 'BAD_CREDENTIALS');
    }
    const hashed = await bcrypt.hash(req.body.newPassword, BCRYPT_ROUNDS);
    await db.query('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?', [hashed, req.user.id]);
    res.json({ message: 'Password changed' });
  }));

module.exports = router;
