// local testing only, delete before deploying
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const bcrypt = require('bcryptjs');
const db = require('../src/config/db');

const email = 'njabuloasande43@gmail.com';
const password = 'Asande@12345';

(async () => {
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const existing = await db.one('SELECT id FROM users WHERE email = ?', [email]);

    if (existing) {
      await db.query(
        `UPDATE users
            SET password_hash = ?, email_verified = 1, role_id = (SELECT id FROM roles WHERE name = 'user'),
                is_active = 1, must_change_password = 0, super_flag = NULL
          WHERE id = ?`,
        [passwordHash, existing.id]
      );
      console.log('Updated test user.');
    } else {
      await db.query(
        `INSERT INTO users (name, surname, email, cellphone, password_hash, role_id, email_verified)
         VALUES (?, ?, ?, ?, ?, (SELECT id FROM roles WHERE name = 'user'), 1)`,
        ['Njabulo', 'Asande', email, '0000000000', passwordHash]
      );
      console.log('Created test user.');
    }
  } finally {
    await db.pool.end();
  }
})().catch((err) => {
  console.error('Could not create or update test user:', err.message);
  process.exitCode = 1;
});
