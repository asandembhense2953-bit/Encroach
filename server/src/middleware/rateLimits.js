const rateLimit = require('express-rate-limit');

const make = (windowMinutes, max, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    handler: (req, res) => res.status(429).json({ error: message, code: 'RATE_LIMIT' }),
  });

module.exports = {
  general: make(15, 600, 'Too many requests. Please try again later.'),
  auth: make(15, 30, 'Too many tries. Please wait a few minutes.'),
  verify: make(15, 20, 'Too many checks. Please wait a few minutes.'),
};
