// Creates missing tables and applies in-place upgrades. Idempotent: safe to run
// on every start, on every deploy and lazily before the first write. Used by
// scripts/setup-database.mjs, instrumentation.ts and lib/database.ts, so the
// site heals itself even when the host runs only `npm run build`.
//
// The statements are embedded here (no file reads at runtime). database/schema.sql
// is the same content for phpMyAdmin users; tests/schema.mjs keeps them in sync.
import mysql from 'mysql2/promise';
import { mysqlConfig } from './mysql-config.mjs';

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS settings (
 id INT PRIMARY KEY, headline VARCHAR(200) NOT NULL, description TEXT NOT NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS applications (
 id CHAR(36) PRIMARY KEY, member_id CHAR(36) NULL, first_name VARCHAR(120) NOT NULL DEFAULT '',
 last_name VARCHAR(120) NOT NULL DEFAULT '', phone VARCHAR(80) NOT NULL DEFAULT '',
 country VARCHAR(120) NOT NULL DEFAULT '', pathway VARCHAR(24) NOT NULL DEFAULT 'network',
 scholarship_reason TEXT NOT NULL, selection_email_sent_at BIGINT NULL,
 name VARCHAR(250) NOT NULL, email VARCHAR(254) NOT NULL, role VARCHAR(200) NOT NULL,
 experience VARCHAR(120) NOT NULL, motivation TEXT NOT NULL, goals TEXT NOT NULL,
 example TEXT NOT NULL, contribution TEXT NOT NULL, commitment VARCHAR(120) NOT NULL,
 consent_at BIGINT NOT NULL, status VARCHAR(40) NOT NULL DEFAULT 'new',
 notes TEXT NOT NULL, created_at BIGINT NOT NULL,
 INDEX idx_applications_created_at (created_at),
 INDEX idx_applications_pathway (pathway,created_at),
 INDEX idx_applications_member (member_id)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS login_attempts (
 id VARCHAR(64) PRIMARY KEY, attempts INT NOT NULL DEFAULT 0, window_start BIGINT NOT NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS members (
 id CHAR(36) PRIMARY KEY,
 email VARCHAR(254) NOT NULL UNIQUE,
 full_name VARCHAR(120) NOT NULL DEFAULT '',
 phone VARCHAR(80) NOT NULL DEFAULT '',
 country VARCHAR(120) NOT NULL DEFAULT '',
 password_hash VARCHAR(255) NOT NULL,
 status VARCHAR(16) NOT NULL DEFAULT 'pending',
 created_at BIGINT NOT NULL,
 approved_at BIGINT NULL,
 last_login_at BIGINT NULL,
 INDEX idx_members_status (status, created_at)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS courses (
 id CHAR(36) PRIMARY KEY,
 title VARCHAR(160) NOT NULL,
 description VARCHAR(400) NOT NULL DEFAULT '',
 thumbnail_url VARCHAR(600) NOT NULL DEFAULT '',
 drive_url VARCHAR(600) NOT NULL,
 sort_order INT NOT NULL DEFAULT 0,
 is_published TINYINT(1) NOT NULL DEFAULT 1,
 created_at BIGINT NOT NULL,
 INDEX idx_courses_order (sort_order, created_at)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS course_access (
 id CHAR(36) PRIMARY KEY,
 course_id CHAR(36) NOT NULL,
 email VARCHAR(254) NOT NULL,
 created_at BIGINT NOT NULL,
 UNIQUE KEY uq_course_access (course_id, email),
 INDEX idx_course_access_email (email),
 CONSTRAINT fk_course_access_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS app_settings (
 k VARCHAR(64) PRIMARY KEY,
 v TEXT NOT NULL,
 updated_at BIGINT NOT NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS media (
 id CHAR(36) PRIMARY KEY,
 mime VARCHAR(80) NOT NULL,
 size INT NOT NULL,
 bytes MEDIUMBLOB NOT NULL,
 created_at BIGINT NOT NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS email_links (
 token_hash CHAR(64) PRIMARY KEY,
 kind VARCHAR(24) NOT NULL,
 subject VARCHAR(254) NOT NULL,
 data MEDIUMTEXT NULL,
 created_at BIGINT NOT NULL,
 expires_at BIGINT NOT NULL,
 used_at BIGINT NULL,
 INDEX idx_email_links_expiry (expires_at)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS emails (
 id CHAR(36) PRIMARY KEY,
 kind VARCHAR(32) NOT NULL,
 recipient VARCHAR(254) NOT NULL,
 application_id CHAR(36) NULL,
 status VARCHAR(16) NOT NULL,
 error VARCHAR(300) NOT NULL DEFAULT '',
 created_at BIGINT NOT NULL,
 INDEX idx_emails_created (created_at),
 INDEX idx_emails_application (application_id, created_at)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS subscribers (
 id CHAR(36) PRIMARY KEY,
 email VARCHAR(254) NOT NULL UNIQUE,
 goal VARCHAR(24) NOT NULL DEFAULT '',
 level VARCHAR(24) NOT NULL DEFAULT '',
 status VARCHAR(16) NOT NULL DEFAULT 'pending',
 created_at BIGINT NOT NULL,
 confirmed_at BIGINT NULL,
 INDEX idx_subscribers_status (status, created_at)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS audit_log (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 at BIGINT NOT NULL,
 action VARCHAR(48) NOT NULL,
 target VARCHAR(64) NOT NULL DEFAULT '',
 detail VARCHAR(300) NOT NULL DEFAULT '',
 INDEX idx_audit_at (at)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS event_counts (
 day CHAR(10) NOT NULL,
 name VARCHAR(32) NOT NULL,
 detail VARCHAR(48) NOT NULL DEFAULT '',
 n INT NOT NULL DEFAULT 0,
 PRIMARY KEY (day, name, detail)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
`;

/** Columns added after the first release. Each is skipped when it already exists. */
export const UPGRADES = [
  ['applications', 'story', 'ALTER TABLE applications ADD COLUMN story TEXT NULL AFTER experience'],
  ['applications', 'member_id', 'ALTER TABLE applications ADD COLUMN member_id CHAR(36) NULL AFTER id, ADD INDEX idx_applications_member (member_id)'],
  ['members', 'phone', "ALTER TABLE members ADD COLUMN phone VARCHAR(80) NOT NULL DEFAULT '' AFTER full_name"],
  ['members', 'country', "ALTER TABLE members ADD COLUMN country VARCHAR(120) NOT NULL DEFAULT '' AFTER phone"],
  // Phase 3. `details` holds the new application's answers as JSON; rows without it are earlier applications.
  ['applications', 'details', 'ALTER TABLE applications ADD COLUMN details MEDIUMTEXT NULL'],
  ['applications', 'decide_by', 'ALTER TABLE applications ADD COLUMN decide_by BIGINT NULL'],
  ['applications', 'decided_at', 'ALTER TABLE applications ADD COLUMN decided_at BIGINT NULL'],
  ['applications', 'accepted_as', 'ALTER TABLE applications ADD COLUMN accepted_as VARCHAR(24) NULL'],
  ['applications', 'terms_accepted_at', 'ALTER TABLE applications ADD COLUMN terms_accepted_at BIGINT NULL'],
];

export const REQUIRED_TABLES = ['settings', 'applications', 'login_attempts', 'members', 'courses', 'course_access', 'media', 'app_settings', 'email_links', 'emails', 'subscribers', 'audit_log', 'event_counts'];

export function schemaStatements(sql = SCHEMA_SQL) {
  return sql.replace(/^--.*$/gm, '').split(';').map((s) => s.trim()).filter(Boolean);
}

/** @param {import('mysql2/promise').Connection} db */
export async function ensureSchema(db, log = console.log) {
  for (const statement of schemaStatements()) await db.query(statement);
  for (const [table, column, ddl] of UPGRADES) {
    const [rows] = await db.query(
      'SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?',
      [table, column],
    );
    if (Number(rows[0].n) === 0) { await db.query(ddl); log(`Added ${table}.${column}.`); }
  }
}

/** Connects with the MYSQL_* environment, ensures the schema, disconnects. */
export async function ensureSchemaFromEnv(log = console.log) {
  const db = await mysql.createConnection(mysqlConfig());
  try { await ensureSchema(db, log); } finally { await db.end(); }
}
