import type { RowDataPacket } from 'mysql2/promise';
import { ensureSchemaOnce, pool } from '@/lib/database';
import { adminConfigurationNote, authConfigured } from '@/lib/admin-session';
import { memberAuthConfigured } from '@/lib/member-session';
import { isAdmin } from '@/lib/data';
import { isLmsOpen } from '@/lib/site-settings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/health — deployment self-check. Anyone sees only whether the site and
 * database are up. Configuration detail is for a signed-in administrator; when the
 * site is unhealthy the same detail is written to the server log.
 */
export async function GET() {
  const schema = await ensureSchemaOnce();
  let database: 'ok' | 'error' = 'error';
  let tables: string[] = [];
  let error: string | undefined;
  try {
    const [rows] = await pool().query<RowDataPacket[]>('SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE()');
    tables = rows.map((r) => String(r.t)).sort();
    database = 'ok';
  } catch (e) { error = (e as { code?: string }).code || (e instanceof Error ? e.message : 'unknown'); }
  const { REQUIRED_TABLES } = await import('@/lib/schema.mjs');
  const missing = REQUIRED_TABLES.filter((t) => !tables.includes(t));
  const ok = database === 'ok' && missing.length === 0 && schema.ok;
  const detail = error || schema.error || '';
  const hint = !ok && /access denied/i.test(detail)
    ? 'MySQL refused the user. On Hostinger try MYSQL_HOST=localhost first; if it must stay a srv…hstgr.io host, allow the address shown in the error under Databases → Remote MySQL. Then reset the database user password and paste it exactly into MYSQL_PASSWORD.'
    : !ok && /Configure MYSQL/i.test(detail) ? 'Add MYSQL_HOST, MYSQL_DATABASE, MYSQL_USER and MYSQL_PASSWORD (or Hostinger DB_* names / DATABASE_URL) and redeploy.'
    : !ok && /ECONNREFUSED|ETIMEDOUT|ENOTFOUND|EAI_AGAIN/i.test(detail) ? 'The database host is unreachable: check MYSQL_HOST and MYSQL_PORT.'
    : !ok && /Unknown database/i.test(detail) ? 'MYSQL_DATABASE must be the full name including the account prefix.'
    : undefined;
  const init = { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } };
  if (!ok) console.error('Health check failed:', detail || `missing tables: ${missing.join(', ')}`, hint || '');
  if (!await isAdmin()) return Response.json({ ok, database }, init);
  return Response.json({
    ok,
    database,
    error,
    missingTables: missing,
    schemaCheck: schema.ok ? 'ok' : schema.error,
    hint,
    adminConfigured: authConfigured(),
    adminNote: adminConfigurationNote(),
    memberAuthConfigured: memberAuthConfigured(),
    memberAreaOpen: await isLmsOpen(),
    webhookConfigured: !!process.env.N8N_WEBHOOK_URL,
    appUrl: process.env.APP_URL || null,
  }, init);
}
