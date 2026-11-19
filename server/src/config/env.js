require('dotenv').config();

const required = ['JWT_SECRET', 'OTP_SECRET', 'DB_NAME'];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing ${key} in .env`);
}
if (process.env.NODE_ENV === 'production' && /change-me/i.test(process.env.JWT_SECRET + process.env.OTP_SECRET)) {
  throw new Error('Set real JWT_SECRET and OTP_SECRET before running in production');
}

module.exports = {
  port: Number(process.env.PORT || 4000),
  isProd: process.env.NODE_ENV === 'production',
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
  },
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  otpSecret: process.env.OTP_SECRET,
  mail: {
    mode: process.env.MAIL_MODE || 'file',
    from: process.env.MAIL_FROM || 'Encroach <no-reply@encroach.example>',
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  siteUrl: (process.env.SITE_URL || 'http://localhost:5173').replace(/\/$/, ''),
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 5),
};
