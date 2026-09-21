import type { RowDataPacket } from 'mysql2/promise';
import { ensureSchemaOnce, pool } from '@/lib/database';
import { authConfigured } from '@/lib/admin-session';
import { memberAuthConfigured } from '@/lib/member-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/health — deployment self-check. No secrets: only which pieces are
 * configured, whether the database answers, and which tables are missing.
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
  return Response.json({
    ok,
    database,
    error,
    missingTables: missing,
    schemaCheck: schema.ok ? 'ok' : schema.error,
    adminConfigured: authConfigured(),
    memberAuthConfigured: memberAuthConfigured(),
    webhookConfigured: !!process.env.N8N_WEBHOOK_URL,
    appUrl: process.env.APP_URL || null,
  }, { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } });
}
