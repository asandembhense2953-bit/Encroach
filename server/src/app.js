const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config/env');
const { general } = require('./middleware/rateLimits');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1);

// While developing, any localhost port is allowed, so Vite switching ports never breaks sign up.
// In production (NODE_ENV=production) only the origins listed in CORS_ORIGINS are allowed.
const isLocalhost = (origin) => /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);

app.use(helmet());
app.use(cors({
  origin: (origin, cb) => {
    const ok = !origin || config.corsOrigins.includes(origin) || (!config.isProd && isLocalhost(origin));
    if (!ok) console.log('CORS blocked:', origin, '| allowed list:', config.corsOrigins);
    return ok ? cb(null, true) : cb(new Error('Origin not allowed'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '100kb' }));
app.use('/api', general);

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/institutions', require('./routes/institutions'));
app.use('/api/qualifications', require('./routes/qualifications'));
app.use('/api/programs', require('./routes/programs'));
app.use('/api/applications', require('./routes/applications'));
app.use('/api/documents', require('./routes/documents'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/superadmin', require('./routes/superadmin'));

app.use(notFound);
app.use((err, req, res, next) => {
  if (err.message === 'Origin not allowed') return res.status(403).json({ error: err.message, code: 'CORS' });
  errorHandler(err, req, res, next);
});

module.exports = app;