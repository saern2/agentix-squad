import mysql, { type Pool, type RowDataPacket, type ResultSetHeader } from 'mysql2/promise';
import { mysqlConfig } from './mysql-config.mjs';
const state = globalThis as typeof globalThis & { agentixPool?: Pool };
export function pool() {
  return state.agentixPool ??= mysql.createPool({
    ...mysqlConfig(), connectionLimit: 5, waitForConnections: true, queueLimit: 50,
  });
}
type Value = string | number | null;
class Statement {
  constructor(private sql: string, private values: Value[] = []) {}
  bind(...values: Value[]) { return new Statement(this.sql, values); }
  async first<T = Record<string, unknown>>(): Promise<T | null> {
    const [rows] = await pool().query<RowDataPacket[]>(this.sql, this.values);
    return (rows[0] as T) ?? null;
  }
  async all() {
    const [rows] = await pool().query<RowDataPacket[]>(this.sql, this.values);
    return { results: rows };
  }
  async run() {
    const [result] = await pool().query<ResultSetHeader>(this.sql, this.values);
    return { meta: { changes: result.affectedRows } };
  }
}
export function database() { return { prepare: (sql: string) => new Statement(sql) }; }
// One account-wide bucket is shared by all app instances; forged IP headers cannot bypass it.
export async function allowLoginAttempt(now = Date.now()) {
  const connection = await pool().getConnection();
  try {
    await connection.beginTransaction();
    await connection.query("INSERT IGNORE INTO login_attempts (id,attempts,window_start) VALUES ('admin',0,?)", [now]);
    const [rows] = await connection.query<RowDataPacket[]>("SELECT attempts,window_start FROM login_attempts WHERE id='admin' FOR UPDATE");
    const expired = now - Number(rows[0].window_start) >= 15 * 60 * 1000;
    if (!expired && Number(rows[0].attempts) >= 10) { await connection.rollback(); return false; }
    await connection.query("UPDATE login_attempts SET attempts=?,window_start=? WHERE id='admin'",
      [expired ? 1 : Number(rows[0].attempts) + 1, expired ? now : rows[0].window_start]);
    await connection.commit(); return true;
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}
