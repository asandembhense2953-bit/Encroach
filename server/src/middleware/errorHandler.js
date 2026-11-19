const multer = require('multer');
const config = require('../config/env');

const notFound = (req, res) => res.status(404).json({ error: 'Route not found', code: 'NOT_FOUND' });

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? `File is too big (max ${config.maxUploadMb} MB)` : 'Upload failed';
    return res.status(400).json({ error: msg, code: err.code });
  }
  if (err.status) {
    return res.status(err.status).json({ error: err.message, code: err.code, ...(err.extra || {}) });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Bad JSON in request', code: 'BAD_JSON' });
  }
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'That record already exists', code: 'DUPLICATE' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side', code: 'SERVER_ERROR' });
};

module.exports = { notFound, errorHandler };
