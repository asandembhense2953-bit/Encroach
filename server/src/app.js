const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config/env');
const { general } = require('./middleware/rateLimits');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({
  origin: (origin, cb) => (!origin || config.corsOrigins.includes(origin) ? cb(null, true) : cb(new Error('Origin not allowed'))),
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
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
