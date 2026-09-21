import fs from 'node:fs';
import mysql from 'mysql2/promise';
import { mysqlConfig } from '../lib/mysql-config.mjs';
if (fs.existsSync('.env')) process.loadEnvFile('.env');
const db = await mysql.createConnection(mysqlConfig());
try {
  const sql = fs.readFileSync(new URL('../database/schema.sql', import.meta.url), 'utf8');
  for (const statement of sql.replace(/^--.*$/gm, '').split(';').map((s) => s.trim()).filter(Boolean)) await db.query(statement);

  // In-place upgrades for databases created by earlier versions. Each one is
  // skipped when the column already exists, so this is safe on every deploy.
  const upgrades = [
    ['applications', 'story', "ALTER TABLE applications ADD COLUMN story TEXT NULL AFTER experience"],
  ];
  for (const [table, column, ddl] of upgrades) {
    const [rows] = await db.query(
      'SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?',
      [table, column],
    );
    if (Number(rows[0].n) === 0) { await db.query(ddl); console.log(`Added ${table}.${column}.`); }
  }
  console.log('Database tables ready. Existing records preserved.');
} finally { await db.end(); }
