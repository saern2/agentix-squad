import { pool } from '@/lib/database';
import type { RowDataPacket } from 'mysql2/promise';

export const runtime = 'nodejs';

/** Serves an uploaded thumbnail. Ids are random UUIDs, so the URL itself is the only key. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response('Not found', { status: 404 });
  try {
    const [rows] = await pool().query<RowDataPacket[]>('SELECT mime,bytes FROM media WHERE id=?', [id]);
    const row = rows[0];
    if (!row) return new Response('Not found', { status: 404 });
    return new Response(new Uint8Array(row.bytes as Buffer), { headers: { 'Content-Type': String(row.mime), 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  } catch (error) { console.error('Media read failed', error); return new Response('Unavailable', { status: 503 }); }
}
