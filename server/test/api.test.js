// Run a fresh database first:  npm run db:setup && npm run db:seed:demo
process.env.NODE_ENV = 'test';
process.env.MAIL_MODE = 'file';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const app = require('../src/app');
const db = require('../src/config/db');
const { isValidSaId } = require('../src/utils/saId');

const outbox = path.resolve(__dirname, '../outbox');
let base, server;
const stamp = Date.now();
const userEmail = `thabo.${stamp}@example.com`;
const otherEmail = `other.${stamp}@example.com`;
const SA_ID = '8001015009087';

const api = async (method, url, { token, body, form } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(base + url, { method, headers, body: payload });
  let data = null;
  const type = res.headers.get('content-type') || '';
  if (type.includes('json')) data = await res.json();
  return { status: res.status, data, res };
};
const mailsTo = (email) => fs.readdirSync(outbox).filter((f) => f.endsWith('.json') && f.includes(email.replace(/[^a-z0-9@.]/gi, '_')))
  .sort().map((f) => JSON.parse(fs.readFileSync(path.join(outbox, f), 'utf8')));
const lastMail = (email) => mailsTo(email).at(-1);
const lastCode = (email) => lastMail(email).text.match(/\b(\d{6})\b/)[1];
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const upload = (token, appId, docType, content = '%PDF-1.4 test', filename = 'scan.pdf', type = 'application/pdf') => {
  const form = new FormData();
  form.append('doc_type', docType);
  form.append('file', new Blob([content], { type }), filename);
  return api('POST', `/api/applications/${appId}/documents`, { token, form });
};

let userToken, otherToken, superToken, adminToken, programIds = {}, app1, app2;

test.before(async () => {
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => { server.close(); await db.pool.end(); });

test('test ID number is valid and bad ones are not', () => {
  assert.equal(isValidSaId(SA_ID), true);
  assert.equal(isValidSaId('8001015009088'), false);
  assert.equal(isValidSaId('1234'), false);
});

test('sign up: weak password and bad cellphone are refused', async () => {
  const r = await api('POST', '/api/auth/signup', { body: { name: 'Thabo', surname: 'Mokoena', email: userEmail, cellphone: '123', password: 'abc' } });
  assert.equal(r.status, 400);
  assert.ok(r.data.fields.password && r.data.fields.cellphone);
});

test('sign up sends a 6 digit OTP, password is stored hashed', async () => {
  const r = await api('POST', '/api/auth/signup', { body: { name: 'Thabo', surname: 'Mokoena', email: userEmail, cellphone: '0821234567', address: '1 Main Rd', password: 'Passw0rdOK' } });
  assert.equal(r.status, 201);
  assert.match(lastCode(userEmail), /^\d{6}$/);
  const row = await db.one('SELECT password_hash, email_verified FROM users WHERE email = ?', [userEmail]);
  assert.match(row.password_hash, /^\$2[aby]\$12\$/);
  assert.notEqual(row.password_hash, 'Passw0rdOK');
  assert.equal(row.email_verified, 0);
});

test('cannot sign in before verifying; wrong OTP refused; right OTP signs in and sends confirmation email', async () => {
  let r = await api('POST', '/api/auth/signin', { body: { email: userEmail, password: 'Passw0rdOK' } });
  assert.equal(r.status, 403);
  assert.equal(r.data.code, 'EMAIL_NOT_VERIFIED');
  r = await api('POST', '/api/auth/verify-otp', { body: { email: userEmail, code: '000000' } });
  assert.equal(r.status, 400);
  const code = lastCode(userEmail);
  r = await api('POST', '/api/auth/verify-otp', { body: { email: userEmail, code } });
  assert.equal(r.status, 200);
  assert.ok(r.data.token);
  await new Promise((ok) => setTimeout(ok, 300)); // the email is sent in the background
  assert.ok(mailsTo(userEmail).some((m) => /signed up on Encroach/i.test(m.subject)), 'confirmation email sent');
});

test('sign in: wrong password gives a general message; user goes to /profile', async () => {
  let r = await api('POST', '/api/auth/signin', { body: { email: userEmail, password: 'WrongPass1' } });
  assert.equal(r.status, 401);
  r = await api('POST', '/api/auth/signin', { body: { email: userEmail, password: 'Passw0rdOK' } });
  assert.equal(r.status, 200);
  assert.equal(r.data.redirect, '/profile');
  assert.equal(r.data.user.role, 'user');
  assert.equal(r.data.user.password_hash, undefined);
  userToken = r.data.token;
});

test('profile can be read and edited; protected routes need a token', async () => {
  assert.equal((await api('GET', '/api/users/me')).status, 401);
  const r = await api('PUT', '/api/users/me', { token: userToken, body: { name: 'Thabo', surname: 'Mokoena', cellphone: '0829998888', address: '2 New St', province: 'KwaZulu-Natal' } });
  assert.equal(r.status, 200);
  assert.equal(r.data.user.cellphone, '0829998888');
});

test('list of institutions', async () => {
  const r = await api('GET', '/api/institutions', { token: userToken });
  assert.ok(r.data.institutions.length >= 25);
  const f = await api('GET', '/api/institutions?province=KwaZulu-Natal', { token: userToken });
  assert.ok(f.data.institutions.every((i) => i.province === 'KwaZulu-Natal'));
});

test('qualification check: unknown, someone elses name, then correct', async () => {
  const mut = (await api('GET', '/api/institutions?q=Mangosuthu', { token: userToken })).data.institutions[0];
  let r = await api('POST', '/api/qualifications/verify', { token: userToken, body: { institution_id: mut.id, student_number: '99999999', name: 'Thabo', surname: 'Mokoena' } });
  assert.equal(r.status, 404);
  r = await api('POST', '/api/qualifications/verify', { token: userToken, body: { institution_id: mut.id, student_number: '21000001', name: 'Someone', surname: 'Else' } });
  assert.equal(r.status, 403);
  r = await api('POST', '/api/qualifications/verify', { token: userToken, body: { institution_id: mut.id, student_number: '21000001', name: 'Thabo', surname: 'Mokoena' } });
  assert.equal(r.status, 200);
  assert.match(r.data.message, /has a Diploma/);
});

test('programmes: nothing in own province lists other provinces', async () => {
  const r = await api('GET', '/api/programs/eligible?province=Western%20Cape', { token: userToken });
  assert.equal(r.status, 200);
  assert.equal(r.data.in_province.length, 0); // the Western Cape sample needs a degree
  assert.match(r.data.message, /no programmes in Western Cape/);
  const provinces = r.data.other_provinces.map((o) => o.province);
  assert.ok(provinces.includes('Gauteng') && provinces.includes('KwaZulu-Natal'));
  assert.ok(!r.data.other_provinces.flatMap((o) => o.programs).some((p) => /Cyber/.test(p.title)), 'honours programme hidden from a diploma holder');
  for (const o of r.data.other_provinces) for (const p of o.programs) programIds[p.title] = p.id;
  const kzn = await api('GET', '/api/programs/eligible?province=KwaZulu-Natal', { token: userToken });
  assert.ok(kzn.data.in_province.length >= 1);
});

test('apply: bad ID, other province needs confirmation, then success; no duplicates', async () => {
  const pid = programIds['SAMPLE: Software Development Learnership'];
  let r = await api('POST', '/api/applications', { token: userToken, body: { program_id: pid, id_number: '1234567890123', course: 'Diploma in IT', province: 'KwaZulu-Natal' } });
  assert.equal(r.status, 400);
  r = await api('POST', '/api/applications', { token: userToken, body: { program_id: programIds['SAMPLE: IT Support Internship'], id_number: SA_ID, course: 'Diploma in IT', province: 'KwaZulu-Natal' } });
  assert.equal(r.status, 409);
  assert.equal(r.data.code, 'OTHER_PROVINCE');
  r = await api('POST', '/api/applications', { token: userToken, body: { program_id: programIds['SAMPLE: IT Support Internship'], id_number: SA_ID, course: 'Diploma in IT', province: 'KwaZulu-Natal', accept_other_province: true } });
  assert.equal(r.status, 201);
  app1 = r.data.application.id;
  assert.equal(r.data.application.documents_complete, false);
  assert.match(r.data.application.id_number, /\*\*\*/); // masked for the student view
  r = await api('POST', '/api/applications', { token: userToken, body: { program_id: pid, id_number: SA_ID, course: 'Diploma in IT', province: 'KwaZulu-Natal' } });
  assert.equal(r.status, 201);
  app2 = r.data.application.id;
  r = await api('POST', '/api/applications', { token: userToken, body: { program_id: pid, id_number: SA_ID, course: 'Diploma in IT', province: 'KwaZulu-Natal' } });
  assert.equal(r.status, 409);
});

test('documents: only PDF/JPG/PNG, real content, mandatory list updates', async () => {
  let r = await upload(userToken, app1, 'id_copy', 'plain text', 'x.txt', 'text/plain');
  assert.equal(r.status, 400);
  r = await upload(userToken, app1, 'id_copy', 'this is not a pdf', 'fake.pdf');
  assert.equal(r.status, 400);
  r = await upload(userToken, app1, 'id_copy');
  assert.equal(r.status, 201);
  assert.deepEqual(r.data.application.missing_documents, ['matric_certificate']);
});

test('a student cannot see or upload to someone elses application', async () => {
  await api('POST', '/api/auth/signup', { body: { name: 'Other', surname: 'Person', email: otherEmail, cellphone: '0821112222', password: 'Passw0rdOK' } });
  const v = await api('POST', '/api/auth/verify-otp', { body: { email: otherEmail, code: lastCode(otherEmail) } });
  otherToken = v.data.token;
  assert.equal((await api('GET', `/api/applications/${app1}`, { token: otherToken })).status, 404);
  assert.equal((await upload(otherToken, app1, 'id_copy')).status, 404);
  const mine = await api('GET', '/api/applications/mine', { token: userToken });
  assert.equal(mine.data.applications.length, 2);
  const docs = (await api('GET', `/api/applications/${app1}`, { token: userToken })).data.application.documents;
  assert.equal((await api('GET', `/api/documents/${docs[0].id}/download`, { token: otherToken })).status, 404);
  assert.equal((await api('GET', `/api/documents/${docs[0].id}/download`, { token: userToken })).status, 200);
});

test('normal user cannot reach admin or super admin routes', async () => {
  assert.equal((await api('GET', '/api/admin/stats', { token: userToken })).status, 403);
  assert.equal((await api('GET', '/api/superadmin/admins', { token: userToken })).status, 403);
});

test('super admin signs in and is sent to the dashboard', async () => {
  const r = await api('POST', '/api/auth/signin', { body: { email: 'superadmin@encroach.example', password: process.env.SUPERADMIN_PASSWORD || 'ChangeThis#2026' } });
  assert.equal(r.status, 200);
  assert.equal(r.data.redirect, '/admin');
  superToken = r.data.token;
  const s = await api('GET', '/api/admin/stats', { token: superToken });
  assert.equal(s.status, 200);
  assert.ok(s.data.applications.total >= 2);
});

test('only one super admin can exist', async () => {
  await assert.rejects(() => db.query(
    `INSERT INTO users (name, surname, email, cellphone, password_hash, role_id, super_flag)
     VALUES ('Second','Super','second.super@example.com','0820000000','x',(SELECT id FROM roles WHERE name='super_admin'),1)`), /Duplicate/);
});

test('super admin creates an admin; temp password is emailed and must be changed', async () => {
  const email = `admin.${stamp}@example.com`;
  let r = await api('POST', '/api/superadmin/admins', { token: superToken, body: { name: 'Anele', surname: 'Admin', email, cellphone: '0831234567' } });
  assert.equal(r.status, 201);
  const temp = lastMail(email).text.match(/Temporary password: (\S+)\./)[1];
  r = await api('POST', '/api/auth/signin', { body: { email, password: temp } });
  assert.equal(r.status, 200);
  assert.equal(r.data.user.mustChangePassword, true);
  adminToken = r.data.token;
  assert.equal((await api('GET', '/api/admin/stats', { token: adminToken })).data.code, 'MUST_CHANGE_PASSWORD');
  r = await api('POST', '/api/auth/change-password', { token: adminToken, body: { currentPassword: temp, newPassword: 'NewAdmin#2026x' } });
  assert.equal(r.status, 200);
  assert.equal((await api('GET', '/api/admin/stats', { token: adminToken })).status, 200);
  assert.equal((await api('GET', '/api/superadmin/admins', { token: adminToken })).status, 403, 'admins cannot create admins');
});

test('admin rejects: needs documents to accept, reason to reject; both send emails; student sees progress', async () => {
  // accept before the matric certificate is uploaded
  let r = await api('PATCH', `/api/admin/applications/${app1}/status`, { token: adminToken, body: { status: 'accepted' } });
  assert.equal(r.status, 400);
  assert.equal(r.data.code, 'DOCS_MISSING');
  // reject without a reason
  r = await api('PATCH', `/api/admin/applications/${app1}/status`, { token: adminToken, body: { status: 'rejected' } });
  assert.equal(r.status, 400);
  r = await api('PATCH', `/api/admin/applications/${app1}/status`, { token: adminToken, body: { status: 'under_review', comment: 'We are checking your documents' } });
  assert.equal(r.status, 200);
  r = await api('PATCH', `/api/admin/applications/${app1}/status`, { token: adminToken, body: { status: 'rejected', reason: 'Documents are not certified' } });
  assert.equal(r.status, 200);
  assert.ok(mailsTo(userEmail).some((m) => /not successful|Update on your application/.test(m.subject) && /not certified/.test(m.text)), 'rejection email with reason');
  const mine = (await api('GET', `/api/applications/${app1}`, { token: userToken })).data.application;
  assert.equal(mine.status, 'rejected');
  assert.equal(mine.reject_reason, 'Documents are not certified');
  assert.deepEqual(mine.history.map((h) => h.status), ['submitted', 'under_review', 'rejected']);
  r = await api('PATCH', `/api/admin/applications/${app1}/status`, { token: adminToken, body: { status: 'accepted' } });
  assert.equal(r.status, 409);
  assert.equal((await upload(userToken, app1, 'matric_certificate')).status, 409);
});

test('admin accepts when both mandatory documents are uploaded; acceptance email is sent', async () => {
  assert.equal((await upload(userToken, app2, 'id_copy')).status, 201);
  assert.equal((await upload(userToken, app2, 'matric_certificate', PNG, 'm.png', 'image/png')).status, 201);
  const detail = await api('GET', `/api/admin/applications/${app2}`, { token: adminToken });
  assert.equal(detail.data.application.documents_complete, true);
  assert.equal(detail.data.application.id_number, SA_ID, 'admin sees the full ID number');
  const r = await api('PATCH', `/api/admin/applications/${app2}/status`, { token: adminToken, body: { status: 'accepted', comment: 'Welcome aboard' } });
  assert.equal(r.status, 200);
  assert.ok(mailsTo(userEmail).some((m) => /accepted/i.test(m.subject)), 'acceptance email');
  const list = await api('GET', '/api/admin/applications?status=accepted', { token: adminToken });
  assert.ok(list.data.applications.some((a) => a.id === app2));
});

test('admin adds a programme and switches it on; student then sees it', async () => {
  let r = await api('POST', '/api/admin/programs', { token: adminToken, body: { title: 'Network Learnership', type: 'learnership', description: 'Learn networking basics', province: 'KwaZulu-Natal', min_level: 'diploma', status: 'draft' } });
  assert.equal(r.status, 201);
  const id = r.data.program.id;
  let list = await api('GET', '/api/programs/eligible?province=KwaZulu-Natal', { token: userToken });
  assert.ok(!list.data.in_province.some((p) => p.id === id), 'draft is hidden');
  r = await api('PATCH', `/api/admin/programs/${id}/status`, { token: adminToken, body: { status: 'open' } });
  assert.equal(r.status, 200);
  list = await api('GET', '/api/programs/eligible?province=KwaZulu-Natal', { token: userToken });
  assert.ok(list.data.in_province.some((p) => p.id === id));
});

test('forgot password with OTP', async () => {
  await api('POST', '/api/auth/forgot-password', { body: { email: otherEmail } });
  const code = lastCode(otherEmail);
  let r = await api('POST', '/api/auth/reset-password', { body: { email: otherEmail, code, password: 'BrandNew#2026' } });
  assert.equal(r.status, 200);
  r = await api('POST', '/api/auth/signin', { body: { email: otherEmail, password: 'BrandNew#2026' } });
  assert.equal(r.status, 200);
});

test('admin actions are written to the audit log', async () => {
  const [{ n }] = await db.query("SELECT COUNT(*) AS n FROM audit_log");
  assert.ok(n >= 3);
});
