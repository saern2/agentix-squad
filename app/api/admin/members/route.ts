import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/data';
import { readJson, noStore } from '@/lib/request';
import { listMembers, memberById, setMemberPassword, setMemberStatus } from '@/lib/members';
import { audit } from '@/lib/audit';
import { hashPassword, temporaryPassword } from '@/lib/member-session';

export const runtime = 'nodejs';
const denied = () => Response.json({ error: 'Administrator access required.' }, { status: 403 });

export async function GET() {
  if (!await isAdmin()) return denied();
  try { return Response.json({ members: await listMembers() }, noStore); }
  catch (error) { console.error(error); return Response.json({ error: 'Members are temporarily unavailable.' }, { status: 503 }); }
}

const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('status'), id: z.string().uuid(), status: z.enum(['pending', 'approved', 'blocked']) }),
  z.object({ action: z.literal('reset_password'), id: z.string().uuid() }),
]);

export async function PATCH(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return denied();
  const body = await readJson(request);
  if (body.response) return body.response;
  const parsed = schema.safeParse(body.data);
  if (!parsed.success) return Response.json({ error: 'Please check the values and try again.' }, { status: 400 });
  const d = parsed.data;
  try {
    const member = await memberById(d.id);
    if (!member) return Response.json({ error: 'Member not found.' }, { status: 404 });
    if (d.action === 'status') { await setMemberStatus(d.id, d.status); await audit('member.' + d.status, d.id, member.email); return Response.json({ ok: true }, noStore); }
    const password = temporaryPassword();
    await setMemberPassword(d.id, await hashPassword(password));
    await audit('member.password_reset', d.id, member.email);
    // Shown once to the administrator, who passes it on. Signs the member out everywhere.
    return Response.json({ ok: true, password }, noStore);
  } catch (error) { console.error(error); return Response.json({ error: 'Your change could not be saved. Please retry.' }, { status: 503 }); }
}
