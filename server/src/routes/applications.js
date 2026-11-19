const fs = require('fs');
const path = require('path');
const express = require('express');
const { z } = require('zod');
const db = require('../config/db');
const validate = require('../middleware/validate');
const { requireAuth, blockIfMustChangePassword } = require('../middleware/auth');
const { upload, uploadRoot, looksLikeType } = require('../middleware/upload');
const { HttpError, asyncHandler } = require('../utils/httpError');
const { PROVINCES, DOC_TYPES, levelLabelByRank } = require('../utils/constants');
const { isValidSaId } = require('../utils/saId');
const { getApplicationDetail } = require('../utils/applicationService');
const { mails } = require('../utils/mailer');

const router = express.Router();
router.use(requireAuth, blockIfMustChangePassword);

const applySchema = z.object({
  program_id: z.coerce.number().int().positive(),
  id_number: z.string().trim().refine(isValidSaId, 'Enter a valid 13 digit South African ID number'),
  course: z.string().trim().min(2, 'Enter the course you did').max(150),
  province: z.enum(PROVINCES, { errorMap: () => ({ message: 'Choose your province' }) }),
  accept_other_province: z.boolean().optional().default(false),
});

// ---- Apply ----
router.post('/', validate(applySchema), asyncHandler(async (req, res) => {
  const d = req.body;
  const program = await db.one(
    `SELECT p.* FROM programs p WHERE p.id = ? AND p.status = 'open'
       AND (p.opens_at IS NULL OR p.opens_at <= CURDATE()) AND (p.closes_at IS NULL OR p.closes_at >= CURDATE())`, [d.program_id]);
  if (!program) throw new HttpError(404, 'This programme is not open for applications', 'PROGRAM_CLOSED');

  const best = await db.one(
    `SELECT MAX(qr.level_rank) AS rank FROM user_qualifications uq
       JOIN qualification_records qr ON qr.id = uq.record_id WHERE uq.user_id = ?`, [req.user.id]);
  if (!best || !best.rank) throw new HttpError(403, 'Confirm your qualification before applying', 'NOT_VERIFIED');
  if (best.rank < program.min_level_rank) {
    throw new HttpError(403, `This programme needs at least a ${levelLabelByRank(program.min_level_rank)}`, 'NOT_QUALIFIED');
  }
  if (program.province !== d.province && !d.accept_other_province) {
    throw new HttpError(409, `This programme is in ${program.province}, but you are from ${d.province}. Confirm that you still want to apply.`,
      'OTHER_PROVINCE', { program_province: program.province });
  }
  const already = await db.one('SELECT id FROM applications WHERE user_id = ? AND program_id = ?', [req.user.id, program.id]);
  if (already) throw new HttpError(409, 'You already applied for this programme', 'ALREADY_APPLIED', { application_id: already.id });

  const applicationId = await db.transaction(async (q) => {
    const r = await q(
      'INSERT INTO applications (user_id, program_id, id_number, course, province) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, program.id, d.id_number, d.course, d.province]);
    await q('INSERT INTO application_status_history (application_id, status, comment, changed_by) VALUES (?, ?, ?, ?)',
      [r.insertId, 'submitted', 'Application submitted', req.user.id]);
    await q('UPDATE users SET province = COALESCE(province, ?) WHERE id = ?', [d.province, req.user.id]);
    return r.insertId;
  });
  mails.applicationReceived(req.user, program);
  res.status(201).json({
    message: 'Application submitted. Now upload your certified ID copy and certified matric certificate.',
    application: await getApplicationDetail(applicationId),
  });
}));

// ---- My applications ----
router.get('/mine', asyncHandler(async (req, res) => {
  const applications = await db.query(
    `SELECT a.id, a.status, a.reject_reason, a.admin_comment, a.created_at, a.updated_at,
            p.title AS program_title, p.type AS program_type, p.province AS program_province,
            (SELECT COUNT(DISTINCT d.doc_type) FROM documents d WHERE d.application_id = a.id
               AND d.doc_type IN ('id_copy','matric_certificate')) AS mandatory_uploaded
       FROM applications a JOIN programs p ON p.id = a.program_id
      WHERE a.user_id = ? ORDER BY a.created_at DESC`, [req.user.id]);
  res.json({ applications: applications.map((a) => ({ ...a, documents_complete: a.mandatory_uploaded >= 2 })) });
}));

// Loads an application and makes sure it belongs to the signed-in user
const ownApplication = asyncHandler(async (req, res, next) => {
  const app = await db.one('SELECT id, user_id, status FROM applications WHERE id = ?', [req.params.id]);
  if (!app || app.user_id !== req.user.id) throw new HttpError(404, 'Application not found', 'NOT_FOUND');
  req.application = app;
  next();
});

router.get('/:id', ownApplication, asyncHandler(async (req, res) => {
  res.json({ application: await getApplicationDetail(req.application.id) });
}));

// ---- Upload a supporting document (form field "doc_type" must come before the "file" field) ----
router.post('/:id/documents', ownApplication, (req, res, next) => {
  if (['accepted', 'rejected'].includes(req.application.status)) {
    return next(new HttpError(409, 'A decision was already made on this application', 'DECIDED'));
  }
  next();
}, upload.single('file'), asyncHandler(async (req, res) => {
  const file = req.file;
  const discard = () => file && fs.promises.unlink(file.path).catch(() => {});
  try {
    if (!file) throw new HttpError(400, 'Choose a file to upload', 'NO_FILE');
    const docType = String(req.body.doc_type || '');
    if (!DOC_TYPES.includes(docType)) throw new HttpError(400, 'Choose what kind of document this is', 'BAD_DOC_TYPE');
    if (!looksLikeType(file.path, file.mimetype)) throw new HttpError(400, 'That file is damaged or not what it says it is', 'BAD_FILE');

    // a new ID copy / matric copy replaces the old one
    if (docType !== 'other') {
      const old = await db.query('SELECT id, stored_name FROM documents WHERE application_id = ? AND doc_type = ?', [req.application.id, docType]);
      for (const o of old) {
        await db.query('DELETE FROM documents WHERE id = ?', [o.id]);
        fs.promises.unlink(path.join(uploadRoot, o.stored_name)).catch(() => {});
      }
    }
    await db.query(
      `INSERT INTO documents (application_id, doc_type, original_name, stored_name, mime_type, size_bytes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.application.id, docType, path.basename(file.originalname).slice(0, 255), file.filename, file.mimetype, file.size]);
    res.status(201).json({ message: 'Document uploaded', application: await getApplicationDetail(req.application.id) });
  } catch (err) {
    await discard();
    throw err;
  }
}));

module.exports = router;
