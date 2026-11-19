const express = require('express');
const db = require('../config/db');
const { requireAuth, blockIfMustChangePassword } = require('../middleware/auth');
const { HttpError, asyncHandler } = require('../utils/httpError');
const { PROVINCES, levelLabelByRank } = require('../utils/constants');

const router = express.Router();
router.use(requireAuth, blockIfMustChangePassword);

const OPEN_NOW = `p.status = 'open' AND (p.opens_at IS NULL OR p.opens_at <= CURDATE()) AND (p.closes_at IS NULL OR p.closes_at >= CURDATE())`;

const view = (p) => ({
  id: p.id, title: p.title, type: p.type, description: p.description, field_of_study: p.field_of_study,
  province: p.province, city: p.city, min_level: levelLabelByRank(p.min_level_rank),
  positions: p.positions, opens_at: p.opens_at, closes_at: p.closes_at, already_applied: !!p.applied,
});

/*
 Programmes the signed-in user qualifies for, split by province:
   in_province       -> programmes in the province the user picked
   other_provinces   -> programmes elsewhere, shown when there is nothing in the user's own province
*/
router.get('/eligible', asyncHandler(async (req, res) => {
  const province = String(req.query.province || req.user.province || '');
  if (!PROVINCES.includes(province)) throw new HttpError(400, 'Choose your province first', 'PROVINCE_REQUIRED');

  const best = await db.one(
    `SELECT MAX(qr.level_rank) AS rank FROM user_qualifications uq
       JOIN qualification_records qr ON qr.id = uq.record_id WHERE uq.user_id = ?`, [req.user.id]);
  if (!best || !best.rank) {
    return res.json({ verified: false, province, in_province: [], other_provinces: [],
      message: 'Confirm your qualification first, then we can show the programmes you qualify for.' });
  }
  const rows = await db.query(
    `SELECT p.*, EXISTS(SELECT 1 FROM applications a WHERE a.program_id = p.id AND a.user_id = ?) AS applied
       FROM programs p WHERE ${OPEN_NOW} AND p.min_level_rank <= ?
      ORDER BY p.closes_at IS NULL, p.closes_at, p.title`, [req.user.id, best.rank]);

  const inProvince = rows.filter((p) => p.province === province).map(view);
  const others = {};
  for (const p of rows.filter((x) => x.province !== province)) (others[p.province] ||= []).push(view(p));
  const otherProvinces = Object.entries(others).map(([name, programs]) => ({ province: name, programs }));

  let message;
  if (inProvince.length) {
    message = `${inProvince.length} programme${inProvince.length > 1 ? 's' : ''} available in ${province} that you qualify for.`;
  } else if (otherProvinces.length) {
    message = `Currently there are no programmes in ${province}, but programmes are available in: ${otherProvinces.map((o) => o.province).join(', ')}. You can apply for one of these.`;
  } else {
    message = 'There are no open programmes that match your qualification right now. Please check again later.';
  }
  res.json({ verified: true, highest_level: levelLabelByRank(best.rank), province, in_province: inProvince, other_provinces: otherProvinces, message });
}));

module.exports = router;
