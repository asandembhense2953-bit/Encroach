# Encroach API

Node + Express + MySQL (XAMPP). See the main README for setup.

Roles: `user`, `admin`, `super_admin` (only one). Passwords are hashed with bcrypt. Sign up needs a 6 digit OTP sent by email. Admins are created by the super admin and get a temporary password by email.

Routes (all under `/api`): `auth`, `users`, `institutions`, `qualifications`, `programs`, `applications`, `documents`, `admin`, `superadmin`. Middlewares are in `src/middleware/`.
