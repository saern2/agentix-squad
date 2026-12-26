import { after } from 'next/server';
import { sameOrigin } from '@/lib/data';
import { validEmail } from '@/lib/application';
import { noStore, readJson } from '@/lib/request';
import { ensureSchemaOnce } from '@/lib/database';
import { allowForm, tooMany } from '@/lib/limits';
import { createLink } from '@/lib/links';
import { emailProvider, sendEmail } from '@/lib/email';
import { resetPassword } from '@/lib/email-templates';
import { memberByEmail, unacceptedScholarship } from '@/lib/members';

export const runtime = 'nodejs';
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  const body = await readJson(request, 1000);
  if (body.response) return body.response;
  const raw = (body.data as { email?: unknown } | null)?.email, email = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (!validEmail(email)) return Response.json({ error: 'Enter an email address like name@example.com.' }, { status: 400 });
  if (!emailProvider()) return Response.json({ error: 'We cannot send reset links just now. Message the Agentix team and we will reset it for you.' }, { status: 503 });
  try {
    await ensureSchemaOnce();
    if (!await allowForm('mail', email)) return tooMany();
    // Looked up after the reply, so neither the answer nor its timing shows who has an account.
    after(async () => {
      try {
        const member = await memberByEmail(email);
        if (!member || member.status === 'blocked') return;
        const kind = await unacceptedScholarship(member.id) ? 'invite_scholarship' : 'password';
        await sendEmail('password', email, resetPassword(member.full_name, await createLink(kind, member.id)));
      } catch (error) { console.error('Reset link failed', error); }
    });
    return Response.json({ ok: true }, noStore);
  } catch (error) { console.error('Reset request failed', error); return Response.json({ error: 'That did not work just now. Please try again.' }, { status: 503 }); }
}
