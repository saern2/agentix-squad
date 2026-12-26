import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/data';
import { noStore, readJson } from '@/lib/request';
import { ensureSchemaOnce } from '@/lib/database';
import { decisions } from '@/lib/application';
import { applicationRow, decide, openPaidAccount, preview, Refused } from '@/lib/decide';

export const runtime = 'nodejs';
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.enum(['preview', 'send']), id: z.string().uuid(), decision: z.enum(decisions), note: z.string().trim().max(1000) }),
  z.object({ action: z.literal('open_account'), id: z.string().uuid() }),
]);
export async function POST(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return Response.json({ error: 'Administrator access required.' }, { status: 403 });
  const body = await readJson(request);
  if (body.response) return body.response;
  const parsed = schema.safeParse(body.data);
  if (!parsed.success) return Response.json({ error: 'Please check the values and try again.' }, { status: 400 });
  const d = parsed.data;
  try {
    await ensureSchemaOnce();
    const row = await applicationRow(d.id);
    if (!row) return Response.json({ error: 'Application not found.' }, { status: 404 });
    if (!row.details) return Response.json({ error: 'Earlier applications are reviewed with the status menu.' }, { status: 409 });
    if (d.action === 'open_account') return Response.json({ ok: true, emailed: await openPaidAccount(row) }, noStore);
    if (d.action === 'preview') return Response.json({ to: row.email, ...preview(row, d.decision, d.note) }, noStore);
    return Response.json({ ok: true, emailed: await decide(row, d.decision, d.note) }, noStore);
  } catch (error) {
    if (error instanceof Refused) return Response.json({ error: error.message }, { status: 409 });
    console.error('Decision failed', error);
    return Response.json({ error: 'The decision could not be completed. Refresh to see what was saved.' }, { status: 503 });
  }
}
