const express = require('express');
const { z } = require('zod');
const db = require('../config/db');
const validate = require('../middleware/validate');
const { requireAuth, blockIfMustChangePassword } = require('../middleware/auth');
const { verify: verifyLimiter } = require('../middleware/rateLimits');
const { HttpError, asyncHandler } = require('../utils/httpError');
const { LEVELS } = require('../utils/constants');

const router = express.Router();
router.use(requireAuth, blockIfMustChangePassword);

const same = (a, b) => a.trim().toLowerCase().replace(/\s+/g, ' ') === b.trim().toLowerCase().replace(/\s+/g, ' ');

const describe = (r) => ({
  record_id: r.id,
  institution: r.institution_name,
  student_number: r.student_number,
  level: r.qualification_level,
  level_label: LEVELS[r.qualification_level]?.label || r.qualification_level,
  level_rank: r.level_rank,
  qualification_name: r.qualification_name,
  field_of_study: r.field_of_study,
  year_completed: r.year_completed,
});

// The user types student number, name and surname for the institution they picked.
router.post('/verify', verifyLimiter, validate(z.object({
  institution_id: z.coerce.number().int().positive(),
  student_number: z.string().trim().min(3, 'Enter your student number').max(30),
  name: z.string().trim().min(2, 'Enter your name').max(100),
  surname: z.string().trim().min(2, 'Enter your surname').max(100),
})), asyncHandler(async (req, res) => {
  const d = req.body;
  // The details typed must be the signed-in person's own, so nobody can look up someone else
  if (!same(d.name, req.user.name) || !same(d.surname, req.user.surname)) {
    throw new HttpError(403, 'The name and surname must match the ones on your Encroach profile', 'NAME_MISMATCH');
  }
  const institution = await db.one('SELECT id, name FROM institutions WHERE id = ?', [d.institution_id]);
  if (!institution) throw new HttpError(404, 'Institution not found', 'NOT_FOUND');

  const records = await db.query(
    `SELECT qr.*, i.name AS institution_name FROM qualification_records qr
       JOIN institutions i ON i.id = qr.institution_id
      WHERE qr.institution_id = ? AND qr.student_number = ?`, [d.institution_id, d.student_number]);
  const matching = records.filter((r) => same(r.name, d.name) && same(r.surname, d.surname));
  if (!matching.length) {
    throw new HttpError(404, `We could not find a record for that student number, name and surname at ${institution.name}`, 'NO_RECORD');
  }
  for (const r of matching) {
    await db.query('INSERT IGNORE INTO user_qualifications (user_id, record_id) VALUES (?, ?)', [req.user.id, r.id]);
  }
  const qualifications = matching.map(describe);
  const best = qualifications.reduce((a, b) => (b.level_rank > a.level_rank ? b : a));
  res.json({
    message: `${d.name} ${d.surname} has a ${best.level_label} in ${best.qualification_name} from ${institution.name}`,
    qualifications,
  });
}));

router.get('/mine', asyncHandler(async (req, res) => {
  const rows = await db.query(
    `SELECT qr.*, i.name AS institution_name FROM user_qualifications uq
       JOIN qualification_records qr ON qr.id = uq.record_id
       JOIN institutions i ON i.id = qr.institution_id
      WHERE uq.user_id = ? ORDER BY qr.level_rank DESC`, [req.user.id]);
  res.json({ qualifications: rows.map(describe) });
}));

module.exports = router;
