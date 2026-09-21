// Creates missing tables and applies in-place upgrades. Idempotent: safe to run
// on every start and every deploy. Used by scripts/setup-database.mjs and by
// instrumentation.ts (server boot), so the site heals itself even when the host
// runs only `npm run build`.
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { mysqlConfig } from './mysql-config.mjs';

/** Columns added after the first release. Each is skipped when it already exists. */
const upgrades = [
  ['applications', 'story', 'ALTER TABLE applications ADD COLUMN story TEXT NULL AFTER experience'],
];

export function schemaStatements() {
  const file = path.join(process.cwd(), 'database', 'schema.sql');
  const sql = fs.readFileSync(file, 'utf8');
  return sql.replace(/^--.*$/gm, '').split(';').map((s) => s.trim()).filter(Boolean);
}

/** @param {import('mysql2/promise').Connection} db */
export async function ensureSchema(db, log = console.log) {
  for (const statement of schemaStatements()) await db.query(statement);
  for (const [table, column, ddl] of upgrades) {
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
