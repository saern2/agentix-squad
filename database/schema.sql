-- MySQL 8 / MariaDB. Safe to rerun; never drops existing records.
CREATE TABLE IF NOT EXISTS settings (
 id INT PRIMARY KEY, headline VARCHAR(200) NOT NULL, description TEXT NOT NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS applications (
 id CHAR(36) PRIMARY KEY, first_name VARCHAR(120) NOT NULL DEFAULT '',
 last_name VARCHAR(120) NOT NULL DEFAULT '', phone VARCHAR(80) NOT NULL DEFAULT '',
 country VARCHAR(120) NOT NULL DEFAULT '', pathway VARCHAR(24) NOT NULL DEFAULT 'network',
 scholarship_reason TEXT NOT NULL, selection_email_sent_at BIGINT NULL,
 name VARCHAR(250) NOT NULL, email VARCHAR(254) NOT NULL, role VARCHAR(200) NOT NULL,
 experience VARCHAR(120) NOT NULL, motivation TEXT NOT NULL, goals TEXT NOT NULL,
 example TEXT NOT NULL, contribution TEXT NOT NULL, commitment VARCHAR(120) NOT NULL,
 consent_at BIGINT NOT NULL, status VARCHAR(40) NOT NULL DEFAULT 'new',
 notes TEXT NOT NULL, created_at BIGINT NOT NULL,
 INDEX idx_applications_created_at (created_at),
 INDEX idx_applications_pathway (pathway,created_at)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS login_attempts (
 id VARCHAR(64) PRIMARY KEY, attempts INT NOT NULL DEFAULT 0, window_start BIGINT NOT NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
