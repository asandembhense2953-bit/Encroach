const express = require('express');
const { z } = require('zod');
const db = require('../config/db');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../utils/httpError');
const { PROVINCES } = require('../utils/constants');
const { userView } = require('../utils/userView');

const router = express.Router();
router.use(requireAuth);

router.get('/me', (req, res) => res.json({ user: userView(req.user) }));

router.put('/me', validate(z.object({
  name: z.string().trim().min(2, 'Enter your name').max(100),
  surname: z.string().trim().min(2, 'Enter your surname').max(100),
  cellphone: z.string().trim().regex(/^(\+27|0)\d{9}$/, 'Use a South African number, e.g. 0821234567'),
  address: z.string().trim().max(255).optional().default(''),
  province: z.enum(PROVINCES).optional(),
})), asyncHandler(async (req, res) => {
  const d = req.body;
  await db.query('UPDATE users SET name=?, surname=?, cellphone=?, address=?, province=COALESCE(?, province) WHERE id=?',
    [d.name, d.surname, d.cellphone, d.address || null, d.province || null, req.user.id]);
  const user = await db.one('SELECT u.*, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?', [req.user.id]);
  res.json({ user: userView(user) });
}));

module.exports = router;
