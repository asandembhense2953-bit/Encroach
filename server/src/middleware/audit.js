const db = require('../config/db');

// Records every successful change (POST, PUT, PATCH, DELETE) made on admin routes
module.exports = (req, res, next) => {
  if (req.method === 'GET') return next();
  res.on('finish', () => {
    if (res.statusCode >= 400 || !req.user) return;
    const target = req.params.id ? Number(req.params.id) : null;
    db.query(
      'INSERT INTO audit_log (user_id, action, target_type, target_id, ip_address) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, `${req.method} ${req.baseUrl}${req.route ? req.route.path : ''}`.slice(0, 100), req.baseUrl.split('/').pop(), target, req.ip]
    ).catch((e) => console.error('Audit failed:', e.message));
  });
  next();
};
