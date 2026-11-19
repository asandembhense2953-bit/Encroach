const config = require('./config/env');
const app = require('./app');
const db = require('./config/db');

db.query('SELECT 1')
  .then(() => app.listen(config.port, () => console.log(`Encroach API running on http://localhost:${config.port}`)))
  .catch((err) => {
    console.error('Cannot connect to MySQL. Is XAMPP MySQL running and is database "encroach" created?\n', err.message);
    process.exit(1);
  });
