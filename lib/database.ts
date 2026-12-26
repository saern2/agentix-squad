import mysql, { type Pool, type RowDataPacket, type ResultSetHeader } from 'mysql2/promise';
import { createHash } from 'node:crypto';
import { mysqlConfig } from './mysql-config.mjs';
const state = globalThis as typeof globalThis & { agentixPool?: Pool; agentixSchema?: Promise<SchemaStatus> };
export function pool() {
  return state.agentixPool ??= mysql.createPool({
    ...mysqlConfig(), connectionLimit: 5, waitForConnections: true, queueLimit: 50,
  });
}
type Value = string | number | null | Buffer;
class Statement {
  constructor(private sql: string, private values: Value[] = []) {}
  bind(...values: Value[]) { return new Statement(this.sql, values); }
  async first<T = Record<string, unknown>>(): Promise<T | null> {
    const [rows] = await pool().query<RowDataPacket[]>(this.sql, this.values);
    return (rows[0] as T) ?? null;
  }
  async all<T = Record<string, unknown>>() {
    const [rows] = await pool().query<RowDataPacket[]>(this.sql, this.values);
    return { results: rows as T[] };
  }
  async run() {
    const [result] = await pool().query<ResultSetHeader>(this.sql, this.values);
    return { meta: { changes: result.affectedRows } };
  }
}
export function database() { return { prepare: (sql: string) => new Statement(sql) }; }

export type SchemaStatus = { ok: boolean; error?: string; at: number };

/**
 * Creates or upgrades the tables once per server process (memoised). Called at
 * boot by instrumentation.ts and lazily by write routes, so a database that was
 * never migrated still works after the first request. A failure is remembered
 * for 60 s and then retried.
 */
export function ensureSchemaOnce(): Promise<SchemaStatus> {
  if (state.agentixSchema) {
    return state.agentixSchema.then((s) => (s.ok || Date.now() - s.at < 60_000 ? s : (state.agentixSchema = undefined, ensureSchemaOnce())));
  }
  state.agentixSchema = (async () => {
    try {
      const { ensureSchema } = await import('./schema.mjs');
      const connection = await pool().getConnection();
      try { await ensureSchema(connection, console.log); } finally { connection.release(); }
      return { ok: true, at: Date.now() };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('Database schema check failed:', message);
      return { ok: false, error: message, at: Date.now() };
    }
  })();
  return state.agentixSchema;
}

/** Throttle key for one member email. Every route that checks a member password must share it. */
export const memberAttemptKey = (email: string) => 'member:' + createHash('sha256').update(email).digest('hex').slice(0, 40);

/**
 * Persistent login throttle shared by all app instances; forged IP headers cannot bypass it.
 * `key` is 'admin' for the administrator account or 'member:<hash>' per member email.
 */
export async function allowLoginAttempt(now = Date.now(), key = 'admin', max = 10) {
  const connection = await pool().getConnection();
  try {
    await connection.beginTransaction();
    // Takes the row lock at once. INSERT IGNORE would share it first and deadlock when requests arrive together.
    await connection.query('INSERT INTO login_attempts (id,attempts,window_start) VALUES (?,0,?) ON DUPLICATE KEY UPDATE id=id', [key, now]);
    const [rows] = await connection.query<RowDataPacket[]>('SELECT attempts,window_start FROM login_attempts WHERE id=? FOR UPDATE', [key]);
    const expired = now - Number(rows[0].window_start) >= 15 * 60 * 1000;
    if (!expired && Number(rows[0].attempts) >= max) { await connection.rollback(); return false; }
    await connection.query('UPDATE login_attempts SET attempts=?,window_start=? WHERE id=?',
      [expired ? 1 : Number(rows[0].attempts) + 1, expired ? now : rows[0].window_start, key]);
    await connection.commit(); return true;
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}
