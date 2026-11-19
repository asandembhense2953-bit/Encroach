// Adds starting data:  institutions, the ONE super admin  (+ sample programmes and records with --demo)
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../src/config/db');

const demo = process.argv.includes('--demo');

// Universities and colleges in South Africa that offer IT / computing qualifications.
// This is a starting list: admins can add more through POST /api/admin/institutions.
const U = 'university', UT = 'university_of_technology', PC = 'private_college';
const institutions = [
  ['University of Cape Town', 'UCT', U, 'Western Cape', 'https://www.uct.ac.za'],
  ['Stellenbosch University', 'SU', U, 'Western Cape', 'https://www.sun.ac.za'],
  ['University of the Western Cape', 'UWC', U, 'Western Cape', 'https://www.uwc.ac.za'],
  ['Cape Peninsula University of Technology', 'CPUT', UT, 'Western Cape', 'https://www.cput.ac.za'],
  ['University of the Witwatersrand', 'Wits', U, 'Gauteng', 'https://www.wits.ac.za'],
  ['University of Pretoria', 'UP', U, 'Gauteng', 'https://www.up.ac.za'],
  ['University of Johannesburg', 'UJ', U, 'Gauteng', 'https://www.uj.ac.za'],
  ['Tshwane University of Technology', 'TUT', UT, 'Gauteng', 'https://www.tut.ac.za'],
  ['Vaal University of Technology', 'VUT', UT, 'Gauteng', 'https://www.vut.ac.za'],
  ['University of South Africa', 'UNISA', U, 'Gauteng', 'https://www.unisa.ac.za'],
  ['University of KwaZulu-Natal', 'UKZN', U, 'KwaZulu-Natal', 'https://www.ukzn.ac.za'],
  ['Durban University of Technology', 'DUT', UT, 'KwaZulu-Natal', 'https://www.dut.ac.za'],
  ['Mangosuthu University of Technology', 'MUT', UT, 'KwaZulu-Natal', 'https://www.mut.ac.za'],
  ['University of Zululand', 'UNIZULU', U, 'KwaZulu-Natal', 'https://www.unizulu.ac.za'],
  ['North-West University', 'NWU', U, 'North West', 'https://www.nwu.ac.za'],
  ['University of the Free State', 'UFS', U, 'Free State', 'https://www.ufs.ac.za'],
  ['Central University of Technology', 'CUT', UT, 'Free State', 'https://www.cut.ac.za'],
  ['Rhodes University', 'RU', U, 'Eastern Cape', 'https://www.ru.ac.za'],
  ['Nelson Mandela University', 'NMU', U, 'Eastern Cape', 'https://www.mandela.ac.za'],
  ['Walter Sisulu University', 'WSU', U, 'Eastern Cape', 'https://www.wsu.ac.za'],
  ['University of Fort Hare', 'UFH', U, 'Eastern Cape', 'https://www.ufh.ac.za'],
  ['University of Limpopo', 'UL', U, 'Limpopo', 'https://www.ul.ac.za'],
  ['University of Venda', 'UNIVEN', U, 'Limpopo', 'https://www.univen.ac.za'],
  ['Belgium Campus iTversity', 'Belgium Campus', PC, 'Gauteng', 'https://www.belgiumcampus.ac.za'],
  ['Eduvos', 'Eduvos', PC, 'Gauteng', 'https://www.eduvos.com'],
  ['Boston City Campus', 'Boston', PC, 'Gauteng', 'https://www.boston.co.za'],
  ['Richfield Graduate Institute of Technology', 'Richfield', PC, 'Gauteng', 'https://www.richfield.ac.za'],
  ['STADIO', 'STADIO', PC, 'Gauteng', 'https://www.stadio.ac.za'],
  ['Varsity College (IIE)', 'Varsity College', PC, 'Gauteng', 'https://www.varsitycollege.co.za'],
];

(async () => {
  for (const i of institutions) {
    await db.query('INSERT IGNORE INTO institutions (name, short_name, type, province, website) VALUES (?, ?, ?, ?, ?)', i);
  }
  console.log(`Institutions: ${institutions.length}`);

  // exactly one super admin (the UNIQUE super_flag column stops a second one)
  const existing = await db.one(`SELECT id FROM users WHERE super_flag = 1`);
  if (!existing) {
    const email = (process.env.SUPERADMIN_EMAIL || 'superadmin@encroach.example').toLowerCase();
    const pw = process.env.SUPERADMIN_PASSWORD || 'ChangeThis#2026';
    if (pw.length < 8) throw new Error('SUPERADMIN_PASSWORD is too short. If it contains a #, wrap the whole value in double quotes in .env');
    await db.query(
      `INSERT INTO users (name, surname, email, cellphone, password_hash, role_id, email_verified, super_flag)
       VALUES (?, ?, ?, '0000000000', ?, (SELECT id FROM roles WHERE name = 'super_admin'), 1, 1)`,
      [process.env.SUPERADMIN_NAME || 'Super', process.env.SUPERADMIN_SURNAME || 'Admin', email, await bcrypt.hash(pw, 12)]);
    console.log(`Super admin created: ${email}`);
  } else console.log('Super admin already exists');

  if (demo) {
    const inst = async (short) => (await db.one('SELECT id FROM institutions WHERE short_name = ?', [short])).id;
    const sa = (await db.one('SELECT id FROM users WHERE super_flag = 1')).id;
    // DEMO ONLY: made-up people so the qualification check can be tried
    const records = [
      ['MUT', '21000001', 'Thabo', 'Mokoena', 'diploma', 2, 'National Diploma in Information Technology', 2024],
      ['Wits', '30000002', 'Ayesha', 'Khan', 'honours', 4, 'BSc Honours in Computer Science', 2025],
      ['UJ', '22000003', 'Lerato', 'Dlamini', 'degree', 3, 'BSc in Information Technology', 2025],
    ];
    for (const r of records) {
      await db.query(
        `INSERT IGNORE INTO qualification_records (institution_id, student_number, name, surname, qualification_level, level_rank, qualification_name, year_completed)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [await inst(r[0]), ...r.slice(1)]);
    }
    // DEMO ONLY: sample programmes
    const programs = [
      ['SAMPLE: IT Support Internship', 'internship', 'Help desk and desktop support for 12 months.', 'Gauteng', 'Johannesburg', 2, 5],
      ['SAMPLE: Software Development Learnership', 'learnership', 'Learn to build web applications with a mentor.', 'KwaZulu-Natal', 'Durban', 2, 10],
      ['SAMPLE: Data Analyst Internship', 'internship', 'Work with the data team on reports and dashboards.', 'Western Cape', 'Cape Town', 3, 3],
      ['SAMPLE: Cyber Security Skills Programme', 'skills_programme', 'Hands-on security training with real tools.', 'Gauteng', 'Pretoria', 4, 4],
    ];
    for (const p of programs) {
      const dup = await db.one('SELECT id FROM programs WHERE title = ?', [p[0]]);
      if (dup) continue;
      await db.query(
        `INSERT INTO programs (title, type, description, province, city, min_level_rank, positions, opens_at, closes_at, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE(), CURDATE() + INTERVAL 90 DAY, 'open', ?)`, [...p, sa]);
    }
    console.log('Demo records and sample programmes added');
  }
  await db.pool.end();
})().catch((e) => { console.error('Seed failed:', e.message); process.exit(1); });
