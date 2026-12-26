-- MySQL 8 / MariaDB. Safe to rerun; never drops existing records.
-- Kept identical to lib/schema.mjs (tests/schema.mjs checks). Columns added later
-- (applications.story, applications.member_id, members.phone, members.country) are
-- applied by scripts/setup-database.mjs / at server start when missing.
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
