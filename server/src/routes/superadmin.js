const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const db = require('../config/db');
const validate = require('../middleware/validate');
const audit = require('../middleware/audit');
const { requireAuth, requireRole } = require('../middleware/auth');
const { HttpError, asyncHandler } = require('../utils/httpError');
const { mails } = require('../utils/mailer');

const router = express.Router();
// Only the one super admin can use these routes
router.use(requireAuth, requireRole('super_admin'), audit);

const tempPassword = () => {
  // 12 characters with upper, lower, digit
  const pick = (set) => set[crypto.randomInt(set.length)];
  const all = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const chars = [pick('ABCDEFGHJKLMNPQRSTUVWXYZ'), pick('abcdefghijkmnopqrstuvwxyz'), pick('23456789')];
  while (chars.length < 12) chars.push(pick(all));
  return chars.sort(() => crypto.randomInt(3) - 1).join('');
};

router.get('/admins', asyncHandler(async (req, res) => {
  const admins = await db.query(
    `SELECT u.id, u.name, u.surname, u.email, u.cellphone, u.is_active, u.last_login_at, u.created_at
       FROM users u WHERE u.role_id = (SELECT id FROM roles WHERE name = 'admin') ORDER BY u.created_at DESC`);
  res.json({ admins });
}));

// The super admin creates an admin; the temporary password is emailed to the new admin
router.post('/admins', validate(z.object({
  name: z.string().trim().min(2).max(100),
  surname: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(150),
  cellphone: z.string().trim().regex(/^(\+27|0)\d{9}$/, 'Use a South African number, e.g. 0821234567'),
})), asyncHandler(async (req, res) => {
  const d = req.body;
  const temp = tempPassword();
  const hashed = await bcrypt.hash(temp, 12);
  let result;
  try {
    result = await db.query(
      `INSERT INTO users (name, surname, email, cellphone, password_hash, role_id, email_verified, must_change_password, created_by)
       VALUES (?, ?, ?, ?, ?, (SELECT id FROM roles WHERE name = 'admin'), 1, 1, ?)`,
      [d.name, d.surname, d.email, d.cellphone, hashed, req.user.id]);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'That email is already registered', 'EMAIL_TAKEN');
    throw e;
  }
  const emailSent = await mails.adminCreated(d, temp);
  res.status(201).json({ admin: { id: result.insertId, ...d, is_active: 1 }, emailSent });
}));

router.patch('/admins/:id/active', validate(z.object({ is_active: z.boolean() })), asyncHandler(async (req, res) => {
  const r = await db.query(
    `UPDATE users SET is_active = ? WHERE id = ? AND role_id = (SELECT id FROM roles WHERE name = 'admin')`,
    [req.body.is_active ? 1 : 0, req.params.id]);
  if (!r.affectedRows) throw new HttpError(404, 'Admin not found', 'NOT_FOUND');
  res.json({ message: req.body.is_active ? 'Admin switched on' : 'Admin switched off' });
}));

module.exports = router;
