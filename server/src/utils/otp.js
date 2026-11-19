const crypto = require('crypto');
const config = require('../config/env');
const db = require('../config/db');
const { HttpError } = require('./httpError');

const OTP_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_SECONDS = 60;

const hash = (userId, purpose, code) =>
  crypto.createHmac('sha256', config.otpSecret).update(`${userId}:${purpose}:${code}`).digest('hex');

// Creates a new 6 digit code (always 100000 to 999999) and returns it so it can be emailed.
async function issueOtp(userId, purpose) {
  const recent = await db.one(
    `SELECT id FROM otp_codes WHERE user_id = ? AND purpose = ? AND used_at IS NULL
       AND created_at > (UTC_TIMESTAMP() - INTERVAL ? SECOND)`,
    [userId, purpose, RESEND_SECONDS]
  );
  if (recent) throw new HttpError(429, `Please wait ${RESEND_SECONDS} seconds before asking for a new code`, 'OTP_COOLDOWN');

  const code = String(crypto.randomInt(100000, 1000000));
  await db.query('UPDATE otp_codes SET used_at = UTC_TIMESTAMP() WHERE user_id = ? AND purpose = ? AND used_at IS NULL', [userId, purpose]);
  await db.query(
    `INSERT INTO otp_codes (user_id, purpose, code_hash, expires_at)
     VALUES (?, ?, ?, UTC_TIMESTAMP() + INTERVAL ? MINUTE)`,
    [userId, purpose, hash(userId, purpose, code), OTP_MINUTES]
  );
  return code;
}

// Throws unless the code is correct, unused and not expired.
async function checkOtp(userId, purpose, code) {
  const row = await db.one(
    `SELECT id, code_hash, attempts FROM otp_codes
      WHERE user_id = ? AND purpose = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP()
      ORDER BY id DESC LIMIT 1`,
    [userId, purpose]
  );
  if (!row) throw new HttpError(400, 'This code has expired. Ask for a new one.', 'OTP_EXPIRED');
  if (row.attempts >= MAX_ATTEMPTS) {
    await db.query('UPDATE otp_codes SET used_at = UTC_TIMESTAMP() WHERE id = ?', [row.id]);
    throw new HttpError(429, 'Too many wrong tries. Ask for a new code.', 'OTP_LOCKED');
  }
  const given = Buffer.from(hash(userId, purpose, String(code)));
  const real = Buffer.from(row.code_hash);
  if (given.length !== real.length || !crypto.timingSafeEqual(given, real)) {
    await db.query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?', [row.id]);
    throw new HttpError(400, 'That code is not correct', 'OTP_WRONG');
  }
  await db.query('UPDATE otp_codes SET used_at = UTC_TIMESTAMP() WHERE id = ?', [row.id]);
}

module.exports = { issueOtp, checkOtp, OTP_MINUTES };
