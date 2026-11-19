const db = require('../config/db');
const { MANDATORY_DOCS, DOC_LABELS } = require('./constants');
const { maskId } = require('./saId');

// Shared by the student and admin routes. fullId=true only for admins who need the whole number.
async function getApplicationDetail(id, { fullId = false } = {}) {
  const app = await db.one(
    `SELECT a.id, a.user_id, a.program_id, a.id_number, a.course, a.province, a.status, a.reject_reason,
            a.admin_comment, a.decided_at, a.created_at, a.updated_at,
            p.title AS program_title, p.type AS program_type, p.province AS program_province,
            u.name AS user_name, u.surname AS user_surname, u.email AS user_email, u.cellphone AS user_cellphone
       FROM applications a
       JOIN programs p ON p.id = a.program_id
       JOIN users u ON u.id = a.user_id
      WHERE a.id = ?`, [id]);
  if (!app) return null;
  const documents = await db.query(
    'SELECT id, doc_type, original_name, mime_type, size_bytes, uploaded_at FROM documents WHERE application_id = ? ORDER BY uploaded_at', [id]);
  const history = await db.query(
    `SELECT h.status, h.comment, h.created_at, CONCAT(u.name, ' ', u.surname) AS changed_by_name
       FROM application_status_history h LEFT JOIN users u ON u.id = h.changed_by
      WHERE h.application_id = ? ORDER BY h.created_at, h.id`, [id]);
  const uploadedTypes = new Set(documents.map((d) => d.doc_type));
  const missing = MANDATORY_DOCS.filter((t) => !uploadedTypes.has(t));
  return {
    ...app,
    id_number: fullId ? app.id_number : maskId(app.id_number),
    documents: documents.map((d) => ({ ...d, label: DOC_LABELS[d.doc_type] })),
    required_documents: MANDATORY_DOCS.map((t) => ({ doc_type: t, label: DOC_LABELS[t], uploaded: uploadedTypes.has(t) })),
    missing_documents: missing,
    documents_complete: missing.length === 0,
    history,
  };
}

module.exports = { getApplicationDetail };
