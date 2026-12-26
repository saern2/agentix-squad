import { database } from './database';

/** Deletes what has served its purpose. Runs at start-up and once a day (instrumentation.ts). Periods are stated on /privacy. */
export async function tidy(now = Date.now()) {
  const day = 86_400_000, run = (sql: string, ...v: number[]) => database().prepare(sql).bind(...v).run();
  try {
    await run('DELETE FROM email_links WHERE expires_at<?', now);
    await run("DELETE FROM subscribers WHERE status='pending' AND created_at<?", now - 30 * day);
    await run('DELETE FROM emails WHERE created_at<?', now - 365 * day);
    await run('DELETE FROM audit_log WHERE at<?', now - 730 * day);
    await run('DELETE FROM login_attempts WHERE window_start<?', now - day);
  } catch (error) { console.error('Housekeeping failed:', error instanceof Error ? error.message : error); }
}
