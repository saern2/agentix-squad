import { randomUUID } from 'node:crypto';
import { isAdmin, sameOrigin } from '@/lib/data';
import { pool } from '@/lib/database';

export const runtime = 'nodejs';
const MAX = 4 * 1024 * 1024; // the browser resizes first; this is only a safety net
const allowed = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

/** Administrator uploads a course thumbnail. Stored in MySQL, served by /api/media/[id]. */
export async function POST(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return Response.json({ error: 'Administrator access required.' }, { status: 403 });
  if (Number(request.headers.get('content-length')) > MAX + 4096) return Response.json({ error: 'That image is too large even after resizing. Try a smaller one.' }, { status: 413 });
  let file: File | null = null;
  try { const form = await request.formData(); const f = form.get('file'); if (f instanceof File) file = f; } catch { /* fall through */ }
  if (!file) return Response.json({ error: 'No image received.' }, { status: 400 });
  if (!allowed.has(file.type)) return Response.json({ error: 'Use a PNG, JPG, WebP or GIF image.' }, { status: 415 });
  if (file.size > MAX) return Response.json({ error: 'That image is too large even after resizing. Try a smaller one.' }, { status: 413 });
  try {
    const id = randomUUID();
    const bytes = Buffer.from(await file.arrayBuffer());
    await pool().query('INSERT INTO media (id,mime,size,bytes,created_at) VALUES (?,?,?,?,?)', [id, file.type, bytes.length, bytes, Date.now()]);
    return Response.json({ url: `/api/media/${id}` }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { console.error('Upload failed', error); return Response.json({ error: 'The image could not be saved. Please retry.' }, { status: 503 }); }
}
