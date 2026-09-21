import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SCHEMA_SQL, REQUIRED_TABLES, schemaStatements } from '../lib/schema.mjs';

// database/schema.sql (for phpMyAdmin users) must stay identical to the embedded schema.
const file = fs.readFileSync(new URL('../database/schema.sql', import.meta.url), 'utf8');
const norm = (sql) => schemaStatements(sql).map((s) => s.replace(/\s+/g, ' '));
assert.deepEqual(norm(file), norm(SCHEMA_SQL), 'database/schema.sql differs from lib/schema.mjs');
for (const t of REQUIRED_TABLES) assert.match(SCHEMA_SQL, new RegExp(`CREATE TABLE IF NOT EXISTS ${t} `), t);
console.log('Passed: embedded schema matches database/schema.sql and covers every required table.');
