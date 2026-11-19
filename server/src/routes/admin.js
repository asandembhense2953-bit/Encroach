const express = require('express');
const { z } = require('zod');
const db = require('../config/db');
const validate = require('../middleware/validate');
const audit = require('../middleware/audit');
const { requireAuth, requireRole, blockIfMustChangePassword } = require('../middleware/auth');
const { HttpError, asyncHandler } = require('../utils/httpError');
const { PROVINCES, LEVELS, levelLabelByRank } = require('../utils/constants');
const { getApplicationDetail } = require('../utils/applicationService');
const { mails } = require('../utils/mailer');

const router = express.Router();
// Everything here is for admins and the super admin only
router.use(requireAuth, requireRole('admin', 'super_admin'), blockIfMustChangePassword, audit);

// ---------- Dashboard ----------
router.get('/stats', asyncHandler(async (req, res) => {
  const [[users], [programs], [apps]] = await Promise.all([
    db.query(`SELECT COUNT(*) AS total, SUM(email_verified = 1) AS verified FROM users WHERE role_id = (SELECT id FROM roles WHERE name = 'user')`),
    db.query(`SELECT COUNT(*) AS total, SUM(status = 'open') AS open_programs, SUM(status = 'draft') AS draft, SUM(status = 'closed') AS closed FROM programs`),
    db.query(`SELECT COUNT(*) AS total, SUM(status = 'submitted') AS submitted, SUM(status = 'under_review') AS under_review,
                     SUM(status = 'accepted') AS accepted, SUM(status = 'rejected') AS rejected FROM applications`),
  ]);
  const recent = await db.query(
    `SELECT a.id, a.status, a.created_at, p.title AS program_title, CONCAT(u.name, ' ', u.surname) AS applicant
       FROM applications a JOIN programs p ON p.id = a.program_id JOIN users u ON u.id = a.user_id
      ORDER BY a.created_at DESC LIMIT 8`);
  const num = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Number(v || 0)]));
  res.json({ users: num(users), programs: num(programs), applications: num(apps), recent_applications: recent });
}));

// ---------- Programmes (internships, learnerships) ----------
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD').nullable().optional();
const programSchema = z.object({
  title: z.string().trim().min(3, 'Enter a title').max(200),
  type: z.enum(['internship', 'learnership', 'skills_programme']),
  description: z.string().trim().min(10, 'Describe the programme').max(5000),
  field_of_study: z.string().trim().max(100).optional().default('Information Technology'),
  province: z.enum(PROVINCES),
  city: z.string().trim().max(100).optional().nullable(),
  min_level: z.enum(Object.keys(LEVELS)),
  positions: z.coerce.number().int().positive().max(10000).optional().nullable(),
  opens_at: date,
  closes_at: date,
  status: z.enum(['draft', 'open', 'closed']).optional().default('draft'),
}).refine((d) => !d.opens_at || !d.closes_at || d.closes_at >= d.opens_at, { path: ['closes_at'], message: 'Closing date must be after the opening date' });

const programValues = (d) => [d.title, d.type, d.description, d.field_of_study, d.province, d.city || null,
  LEVELS[d.min_level].rank, d.positions || null, d.opens_at || null, d.closes_at || null, d.status];

const programView = (p) => ({ ...p, min_level: Object.keys(LEVELS).find((k) => LEVELS[k].rank === p.min_level_rank), min_level_label: levelLabelByRank(p.min_level_rank) });

router.get('/programs', asyncHandler(async (req, res) => {
  const rows = await db.query(
    `SELECT p.*, (SELECT COUNT(*) FROM applications a WHERE a.program_id = p.id) AS applications
       FROM programs p ORDER BY p.created_at DESC`);
  res.json({ programs: rows.map(programView) });
}));

router.post('/programs', validate(programSchema), asyncHandler(async (req, res) => {
  const r = await db.query(
    `INSERT INTO programs (title, type, description, field_of_study, province, city, min_level_rank, positions, opens_at, closes_at, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [...programValues(req.body), req.user.id]);
  res.status(201).json({ program: programView(await db.one('SELECT * FROM programs WHERE id = ?', [r.insertId])) });
}));

router.put('/programs/:id', validate(programSchema), asyncHandler(async (req, res) => {
  const r = await db.query(
    `UPDATE programs SET title=?, type=?, description=?, field_of_study=?, province=?, city=?, min_level_rank=?, positions=?, opens_at=?, closes_at=?, status=? WHERE id=?`,
    [...programValues(req.body), req.params.id]);
  if (!r.affectedRows) throw new HttpError(404, 'Programme not found', 'NOT_FOUND');
  res.json({ program: programView(await db.one('SELECT * FROM programs WHERE id = ?', [req.params.id])) });
}));

// The button the admin uses to switch a programme on ("we have this learnership this year") or off
router.patch('/programs/:id/status', validate(z.object({ status: z.enum(['draft', 'open', 'closed']) })), asyncHandler(async (req, res) => {
  const r = await db.query('UPDATE programs SET status = ? WHERE id = ?', [req.body.status, req.params.id]);
  if (!r.affectedRows) throw new HttpError(404, 'Programme not found', 'NOT_FOUND');
  res.json({ program: programView(await db.one('SELECT * FROM programs WHERE id = ?', [req.params.id])) });
}));

// ---------- Applications ----------
router.get('/applications', asyncHandler(async (req, res) => {
  const where = [];
  const params = [];
  if (req.query.status) { where.push('a.status = ?'); params.push(String(req.query.status)); }
  if (req.query.program_id) { where.push('a.program_id = ?'); params.push(Number(req.query.program_id)); }
  if (req.query.q) {
    where.push('(u.name LIKE ? OR u.surname LIKE ? OR u.email LIKE ?)');
    const like = `%${String(req.query.q).slice(0, 60)}%`;
    params.push(like, like, like);
  }
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const offset = (Math.max(Number(req.query.page) || 1, 1) - 1) * limit;
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const rows = await db.query(
    `SELECT a.id, a.status, a.created_at, a.province, p.title AS program_title, p.province AS program_province,
            CONCAT(u.name, ' ', u.surname) AS applicant, u.email,
            (SELECT COUNT(DISTINCT d.doc_type) FROM documents d WHERE d.application_id = a.id AND d.doc_type IN ('id_copy','matric_certificate')) AS mandatory_uploaded
       FROM applications a JOIN programs p ON p.id = a.program_id JOIN users u ON u.id = a.user_id
       ${whereSql} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
  const [{ total }] = await db.query(
    `SELECT COUNT(*) AS total FROM applications a JOIN users u ON u.id = a.user_id ${whereSql}`, params);
  res.json({ applications: rows.map((r) => ({ ...r, documents_complete: r.mandatory_uploaded >= 2 })), total, page: Math.floor(offset / limit) + 1, limit });
}));

router.get('/applications/:id', asyncHandler(async (req, res) => {
  const application = await getApplicationDetail(req.params.id, { fullId: true });
  if (!application) throw new HttpError(404, 'Application not found', 'NOT_FOUND');
  const qualifications = await db.query(
    `SELECT qr.qualification_name, qr.qualification_level, qr.student_number, qr.year_completed, i.name AS institution
       FROM user_qualifications uq JOIN qualification_records qr ON qr.id = uq.record_id JOIN institutions i ON i.id = qr.institution_id
      WHERE uq.user_id = ?`, [application.user_id]);
  res.json({ application, qualifications });
}));

// Move an application forward. Rejecting needs a reason. Accepting needs the mandatory documents.
router.patch('/applications/:id/status', validate(z.object({
  status: z.enum(['under_review', 'accepted', 'rejected']),
  reason: z.string().trim().max(2000).optional(),
  comment: z.string().trim().max(2000).optional(),
}).refine((d) => d.status !== 'rejected' || (d.reason && d.reason.length >= 5), {
  path: ['reason'], message: 'Give a reason when rejecting an application',
})), asyncHandler(async (req, res) => {
  const { status, reason, comment } = req.body;
  const id = Number(req.params.id);
  const current = await getApplicationDetail(id, { fullId: true });
  if (!current) throw new HttpError(404, 'Application not found', 'NOT_FOUND');
  if (['accepted', 'rejected'].includes(current.status)) throw new HttpError(409, 'A decision was already made on this application', 'DECIDED');
  if (status === 'accepted' && !current.documents_complete) {
    throw new HttpError(400, `Cannot accept yet. Missing: ${current.missing_documents.join(', ')}`, 'DOCS_MISSING');
  }
  const decided = status !== 'under_review';
  await db.transaction(async (q) => {
    await q(`UPDATE applications SET status = ?, reject_reason = ?, admin_comment = ?, decided_by = ?, decided_at = ${decided ? 'UTC_TIMESTAMP()' : 'NULL'} WHERE id = ?`,
      [status, status === 'rejected' ? reason : null, comment || null, decided ? req.user.id : null, id]);
    await q('INSERT INTO application_status_history (application_id, status, comment, changed_by) VALUES (?, ?, ?, ?)',
      [id, status, status === 'rejected' ? `${reason}${comment ? ' | ' + comment : ''}` : comment || null, req.user.id]);
  });
  // The applicant is emailed for both accepted and rejected
  if (decided) {
    const sent = await mails.decision({ name: current.user_name, email: current.user_email }, { title: current.program_title }, status, reason, comment);
    await db.query('UPDATE application_status_history SET email_sent = ? WHERE application_id = ? AND status = ? ORDER BY id DESC LIMIT 1', [sent ? 1 : 0, id, status]);
  }
  res.json({ application: await getApplicationDetail(id, { fullId: true }) });
}));

// ---------- Users (read only list) ----------
router.get('/users', asyncHandler(async (req, res) => {
  const users = await db.query(
    `SELECT u.id, u.name, u.surname, u.email, u.cellphone, u.province, u.email_verified, u.is_active, u.created_at
       FROM users u WHERE u.role_id = (SELECT id FROM roles WHERE name = 'user') ORDER BY u.created_at DESC LIMIT 200`);
  res.json({ users });
}));

// ---------- Institutions and qualification records ----------
router.post('/institutions', validate(z.object({
  name: z.string().trim().min(3).max(150),
  short_name: z.string().trim().max(30).optional().nullable(),
  type: z.enum(['university', 'university_of_technology', 'private_college', 'tvet_college']),
  province: z.enum(PROVINCES),
  website: z.string().trim().url().max(200).optional().nullable(),
})), asyncHandler(async (req, res) => {
  const d = req.body;
  const r = await db.query('INSERT INTO institutions (name, short_name, type, province, website) VALUES (?, ?, ?, ?, ?)',
    [d.name, d.short_name || null, d.type, d.province, d.website || null]);
  res.status(201).json({ institution: await db.one('SELECT * FROM institutions WHERE id = ?', [r.insertId]) });
}));

// Bulk import of what an institution has on record (until a real verification feed exists)
router.post('/qualification-records', validate(z.object({
  records: z.array(z.object({
    institution_id: z.coerce.number().int().positive(),
    student_number: z.string().trim().min(3).max(30),
    name: z.string().trim().min(2).max(100),
    surname: z.string().trim().min(2).max(100),
    qualification_level: z.enum(Object.keys(LEVELS)),
    qualification_name: z.string().trim().min(3).max(200),
    field_of_study: z.string().trim().max(100).optional().default('Information Technology'),
    year_completed: z.coerce.number().int().min(1950).max(2100).optional().nullable(),
  })).min(1).max(500),
})), asyncHandler(async (req, res) => {
  let added = 0;
  for (const r of req.body.records) {
    const result = await db.query(
      `INSERT IGNORE INTO qualification_records (institution_id, student_number, name, surname, qualification_level, level_rank, qualification_name, field_of_study, year_completed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [r.institution_id, r.student_number, r.name, r.surname, r.qualification_level, LEVELS[r.qualification_level].rank, r.qualification_name, r.field_of_study, r.year_completed || null]);
    added += result.affectedRows;
  }
  res.status(201).json({ added, skipped: req.body.records.length - added });
}));

module.exports = router;
