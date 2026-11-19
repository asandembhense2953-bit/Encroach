// Creates the database and all tables from schema.sql  (WARNING: drops existing tables)
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });
  let sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const name = process.env.DB_NAME || 'encroach';
  sql = sql.replace(/\bencroach\b/g, name);
  await conn.query(sql);
  console.log(`Database "${name}" created with all tables and indexes.`);
  await conn.end();
})().catch((e) => { console.error('Setup failed:', e.message); process.exit(1); });
