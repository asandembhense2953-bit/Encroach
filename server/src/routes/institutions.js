const express = require('express');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../utils/httpError');

const router = express.Router();
router.use(requireAuth);

// List of universities and colleges in South Africa that offer IT
router.get('/', asyncHandler(async (req, res) => {
  const where = [];
  const params = [];
  if (req.query.province) { where.push('province = ?'); params.push(String(req.query.province)); }
  if (req.query.type) { where.push('type = ?'); params.push(String(req.query.type)); }
  if (req.query.q) { where.push('name LIKE ?'); params.push(`%${String(req.query.q).slice(0, 60)}%`); }
  const institutions = await db.query(
    `SELECT id, name, short_name, type, province, website FROM institutions
     ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY name`, params);
  res.json({ institutions });
}));

module.exports = router;
