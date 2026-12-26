import { sameOrigin } from '@/lib/data';
import { clean, validEmail } from '@/lib/application';
import { noStore, readJson } from '@/lib/request';
import { ensureSchemaOnce } from '@/lib/database';
import { allowForm, tooMany } from '@/lib/limits';
import { createLink } from '@/lib/links';
import { emailProvider, sendEmail } from '@/lib/email';
import { resumeDraft } from '@/lib/email-templates';

export const runtime = 'nodejs';
const unavailable = () => Response.json({ error: 'We cannot email your link just now. Your answers stay on this page while the tab is open.' }, { status: 503 });

/** "Save and finish later": stores the answers for 30 days and emails a private link to them. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  const body = await readJson(request, 12000);
  if (body.response) return body.response;
  const data = (body.data ?? {}) as Record<string, unknown>, email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  if (data.website) return Response.json({ ok: true }, noStore);
  if (!validEmail(email)) return Response.json({ error: 'Enter an email address like name@example.com.' }, { status: 400 });
  if (!emailProvider()) return unavailable();
  try {
    await ensureSchemaOnce();
    if (!await allowForm('mail', email)) return tooMany();
    // Agreement and marketing consent are given at submission, so they are never carried over.
    const answers = { ...clean(data.answers), conduct: false, weekly: false };
    const link = await createLink('draft', email, JSON.stringify({ ...answers, email: answers.email || email }));
    return await sendEmail('draft', email, resumeDraft(link)) ? Response.json({ ok: true }, noStore) : unavailable();
  } catch (error) { console.error('Draft could not be saved', error); return unavailable(); }
}
