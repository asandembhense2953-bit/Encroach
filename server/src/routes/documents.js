const path = require('path');
const fs = require('fs');
const express = require('express');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { uploadRoot } = require('../middleware/upload');
const { HttpError, asyncHandler } = require('../utils/httpError');

const router = express.Router();
router.use(requireAuth);

// Files are never public: only the owner or an admin can download them
router.get('/:id/download', asyncHandler(async (req, res) => {
  const doc = await db.one(
    `SELECT d.*, a.user_id FROM documents d JOIN applications a ON a.id = d.application_id WHERE d.id = ?`, [req.params.id]);
  const isAdmin = ['admin', 'super_admin'].includes(req.user.role);
  if (!doc || (!isAdmin && doc.user_id !== req.user.id)) throw new HttpError(404, 'Document not found', 'NOT_FOUND');
  const file = path.join(uploadRoot, path.basename(doc.stored_name));
  if (!fs.existsSync(file)) throw new HttpError(404, 'File is missing', 'NOT_FOUND');
  res.setHeader('Content-Type', doc.mime_type);
  res.setHeader('Content-Disposition', `inline; filename="${doc.original_name.replace(/[^\w.\- ]/g, '_')}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(file);
}));

module.exports = router;
