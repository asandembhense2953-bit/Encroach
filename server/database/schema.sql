-- Encroach database (MySQL / MariaDB, works in XAMPP)
-- Run with:  npm run db:setup     (or import this file in phpMyAdmin)

CREATE DATABASE IF NOT EXISTS encroach CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE encroach;

-- Drop in reverse order so the script can be run again on a test database
DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS documents;
DROP TABLE IF EXISTS application_status_history;
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS programs;
DROP TABLE IF EXISTS user_qualifications;
DROP TABLE IF EXISTS qualification_records;
DROP TABLE IF EXISTS institutions;
DROP TABLE IF EXISTS otp_codes;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;

-- ---------------------------------------------------------------
-- roles: user, admin, super_admin
-- ---------------------------------------------------------------
CREATE TABLE roles (
  id   TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(30) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------
-- users: everyone with an account (students, admins, super admin)
-- ---------------------------------------------------------------
CREATE TABLE users (
  id                   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name                 VARCHAR(100) NOT NULL,
  surname              VARCHAR(100) NOT NULL,
  email                VARCHAR(150) NOT NULL,
  cellphone            VARCHAR(20)  NOT NULL,
  address              VARCHAR(255) NULL,
  province             VARCHAR(30)  NULL,
  password_hash        VARCHAR(255) NOT NULL,            -- bcrypt hash, never the password
  role_id              TINYINT UNSIGNED NOT NULL,
  email_verified       TINYINT(1) NOT NULL DEFAULT 0,    -- 1 after the OTP is entered
  is_active            TINYINT(1) NOT NULL DEFAULT 1,
  must_change_password TINYINT(1) NOT NULL DEFAULT 0,    -- 1 for admins created with a temporary password
  super_flag           TINYINT NULL DEFAULT NULL,        -- 1 only for the super admin; UNIQUE => only one can exist
  created_by           INT UNSIGNED NULL,
  last_login_at        DATETIME NULL,
  created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_super (super_flag),
  KEY idx_users_role (role_id, is_active),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id),
  CONSTRAINT fk_users_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------
-- otp_codes: 6 digit codes sent by email (stored hashed, expire)
-- ---------------------------------------------------------------
CREATE TABLE otp_codes (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  purpose    ENUM('signup','reset') NOT NULL,
  code_hash  CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  attempts   TINYINT UNSIGNED NOT NULL DEFAULT 0,
  used_at    DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_otp_lookup (user_id, purpose, used_at, expires_at),
  KEY idx_otp_expiry (expires_at),
  CONSTRAINT fk_otp_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------
-- institutions: universities and colleges in South Africa that offer IT
-- ---------------------------------------------------------------
CREATE TABLE institutions (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(150) NOT NULL,
  short_name VARCHAR(30)  NULL,
  type       ENUM('university','university_of_technology','private_college','tvet_college') NOT NULL,
  province   VARCHAR(30)  NOT NULL,
  website    VARCHAR(200) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_institutions_name (name),
  KEY idx_institutions_province (province),
  KEY idx_institutions_type (type)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------
-- qualification_records: what each institution has on record for a student number
-- (stand-in for a real verification feed from the institution)
-- ---------------------------------------------------------------
CREATE TABLE qualification_records (
  id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  institution_id      INT UNSIGNED NOT NULL,
  student_number      VARCHAR(30)  NOT NULL,
  name                VARCHAR(100) NOT NULL,
  surname             VARCHAR(100) NOT NULL,
  qualification_level VARCHAR(30)  NOT NULL,   -- national_certificate, diploma, degree, honours, masters, doctorate
  level_rank          TINYINT UNSIGNED NOT NULL,
  qualification_name  VARCHAR(200) NOT NULL,
  field_of_study      VARCHAR(100) NOT NULL DEFAULT 'Information Technology',
  year_completed      SMALLINT UNSIGNED NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_qr_student_qual (institution_id, student_number, qualification_name),
  KEY idx_qr_lookup (institution_id, student_number),
  CONSTRAINT fk_qr_institution FOREIGN KEY (institution_id) REFERENCES institutions (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------
-- user_qualifications: records a user has confirmed
-- ---------------------------------------------------------------
CREATE TABLE user_qualifications (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  record_id   INT UNSIGNED NOT NULL,
  verified_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_uq_user_record (user_id, record_id),
  KEY idx_uq_user (user_id),
  CONSTRAINT fk_uq_user   FOREIGN KEY (user_id)   REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_uq_record FOREIGN KEY (record_id) REFERENCES qualification_records (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------
-- programs: internships, learnerships and skills programmes added by admins
-- ---------------------------------------------------------------
CREATE TABLE programs (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title          VARCHAR(200) NOT NULL,
  type           ENUM('internship','learnership','skills_programme') NOT NULL,
  description    TEXT NOT NULL,
  field_of_study VARCHAR(100) NOT NULL DEFAULT 'Information Technology',
  province       VARCHAR(30)  NOT NULL,
  city           VARCHAR(100) NULL,
  min_level_rank TINYINT UNSIGNED NOT NULL DEFAULT 1,   -- lowest qualification level that qualifies
  positions      SMALLINT UNSIGNED NULL,
  opens_at       DATE NULL,
  closes_at      DATE NULL,
  status         ENUM('draft','open','closed') NOT NULL DEFAULT 'draft',   -- admin switches it on
  created_by     INT UNSIGNED NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_programs_search (status, province, closes_at),
  KEY idx_programs_level (min_level_rank),
  KEY idx_programs_type (type),
  CONSTRAINT fk_programs_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------
-- applications
-- ---------------------------------------------------------------
CREATE TABLE applications (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       INT UNSIGNED NOT NULL,
  program_id    INT UNSIGNED NOT NULL,
  id_number     CHAR(13) NOT NULL,
  course        VARCHAR(150) NOT NULL,
  province      VARCHAR(30)  NOT NULL,             -- province the applicant is from
  status        ENUM('submitted','under_review','accepted','rejected') NOT NULL DEFAULT 'submitted',
  reject_reason TEXT NULL,                         -- required when status = rejected
  admin_comment TEXT NULL,                         -- latest comment shown to the applicant
  decided_by    INT UNSIGNED NULL,
  decided_at    DATETIME NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_app_user_program (user_id, program_id),   -- one application per programme
  KEY idx_app_program_status (program_id, status),
  KEY idx_app_status_created (status, created_at),
  CONSTRAINT fk_app_user    FOREIGN KEY (user_id)    REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_app_program FOREIGN KEY (program_id) REFERENCES programs (id),
  CONSTRAINT fk_app_decider FOREIGN KEY (decided_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- progress shown to the applicant
CREATE TABLE application_status_history (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id INT UNSIGNED NOT NULL,
  status         ENUM('submitted','under_review','accepted','rejected') NOT NULL,
  comment        TEXT NULL,
  changed_by     INT UNSIGNED NULL,
  email_sent     TINYINT(1) NOT NULL DEFAULT 0,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_hist_app (application_id, created_at),
  CONSTRAINT fk_hist_app  FOREIGN KEY (application_id) REFERENCES applications (id) ON DELETE CASCADE,
  CONSTRAINT fk_hist_user FOREIGN KEY (changed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------
-- documents: supporting documents (files live on disk, only the name is stored here)
-- ---------------------------------------------------------------
CREATE TABLE documents (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  application_id INT UNSIGNED NOT NULL,
  doc_type       ENUM('id_copy','matric_certificate','qualification_certificate','other') NOT NULL,
  original_name  VARCHAR(255) NOT NULL,
  stored_name    VARCHAR(100) NOT NULL,
  mime_type      VARCHAR(100) NOT NULL,
  size_bytes     INT UNSIGNED NOT NULL,
  uploaded_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_doc_app_type (application_id, doc_type),
  CONSTRAINT fk_doc_app FOREIGN KEY (application_id) REFERENCES applications (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------
-- audit_log: what admins changed
-- ---------------------------------------------------------------
CREATE TABLE audit_log (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NULL,
  action      VARCHAR(100) NOT NULL,
  target_type VARCHAR(50)  NULL,
  target_id   INT UNSIGNED NULL,
  ip_address  VARCHAR(45)  NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_user (user_id, created_at),
  KEY idx_audit_created (created_at),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

INSERT INTO roles (name) VALUES ('user'), ('admin'), ('super_admin');
