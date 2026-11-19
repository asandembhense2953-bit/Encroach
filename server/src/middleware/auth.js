const jwt = require('jsonwebtoken');
const config = require('../config/env');
const db = require('../config/db');
const { HttpError, asyncHandler } = require('../utils/httpError');

const signToken = (user) =>
  jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

// 1. Reads the Bearer token  2. loads the user from the database so a blocked account stops working at once
const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'Please sign in', 'NO_TOKEN');
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please sign in again.', 'BAD_TOKEN');
  }
  const user = await db.one(
    `SELECT u.id, u.name, u.surname, u.email, u.cellphone, u.address, u.province, u.is_active,
            u.email_verified, u.must_change_password, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
    [payload.sub]
  );
  if (!user || !user.is_active) throw new HttpError(401, 'This account is not active', 'INACTIVE');
  req.user = user;
  next();
});

// Role check: requireRole('admin', 'super_admin')
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(new HttpError(403, 'You are not allowed to do this', 'FORBIDDEN'));

// Admins who still use a temporary password must change it first
const blockIfMustChangePassword = (req, res, next) =>
  req.user.must_change_password
    ? next(new HttpError(403, 'Please change your temporary password first', 'MUST_CHANGE_PASSWORD'))
    : next();

module.exports = { signToken, requireAuth, requireRole, blockIfMustChangePassword };
