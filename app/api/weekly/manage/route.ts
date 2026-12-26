import { sameOrigin } from '@/lib/data';
import { noStore, readJson } from '@/lib/request';
import { sign, unsign } from '@/lib/links';
import { setSubscription } from '@/lib/subscribers';

export const runtime = 'nodejs';
/** Confirm or stop the weekly email with the signed link from an email. No sign-in needed. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  const body = await readJson(request, 1000);
  if (body.response) return body.response;
  const { action, token } = (body.data ?? {}) as { action?: unknown; token?: unknown };
  const on = action === 'confirm', id = on || action === 'stop' ? unsign(on ? 'weekly-confirm' : 'weekly-stop', token) : null;
  try {
    if (!id || !await setSubscription(id, on)) return Response.json({ error: 'This link is incomplete or no longer valid. Sign up again to get a new one.' }, { status: 404 });
    return Response.json({ ok: true, ...(on ? { stop: sign('weekly-stop', id) } : {}) }, noStore);
  } catch (error) { console.error('Weekly email change failed', error); return Response.json({ error: 'That did not work just now. Please try again.' }, { status: 503 }); }
}
