import { after } from 'next/server';
import { sameOrigin } from '@/lib/data';
import { goals, mountain, validEmail } from '@/lib/application';
import { noStore, readJson } from '@/lib/request';
import { ensureSchemaOnce } from '@/lib/database';
import { allowForm, tooMany } from '@/lib/limits';
import { emailProvider } from '@/lib/email';
import { subscribe } from '@/lib/subscribers';
import { count } from '@/lib/count';

export const runtime = 'nodejs';
const unavailable = () => Response.json({ error: 'Sign-up is not available just now. Please try again later.' }, { status: 503 });
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  const body = await readJson(request, 2000);
  if (body.response) return body.response;
  const d = (body.data ?? {}) as Record<string, unknown>, email = typeof d.email === 'string' ? d.email.trim().toLowerCase() : '';
  if (d.website) return Response.json({ ok: true }, noStore);
  if (!validEmail(email)) return Response.json({ error: 'Enter an email address like name@example.com.' }, { status: 400 });
  if (!emailProvider()) return unavailable();
  const pick = (options: { value: string }[], v: unknown) => options.find((o) => o.value === v)?.value ?? '';
  try {
    await ensureSchemaOnce();
    if (!await allowForm('mail', email)) return tooMany();
    // The answer is the same whether or not the address is already subscribed.
    after(async () => { try { await subscribe(email, pick(goals, d.goal), pick(mountain, d.level)); await count('waitlist_submit'); } catch (error) { console.error('Weekly sign-up failed', error); } });
    return Response.json({ ok: true }, noStore);
  } catch (error) { console.error('Weekly sign-up failed', error); return unavailable(); }
}
