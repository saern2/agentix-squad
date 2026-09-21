import { cookies } from 'next/headers';
import { z } from 'zod';
import { sameOrigin } from '@/lib/data';
import { readJson, noStore } from '@/lib/request';
import { currentMember, setMemberPassword } from '@/lib/members';
import { checkPassword, createMemberSession, hashPassword, memberCookieOptions, MEMBER_COOKIE } from '@/lib/member-session';

export const runtime = 'nodejs';
const schema = z.object({ current: z.string().min(1).max(256), password: z.string().min(8, 'Use at least 8 characters.').max(256) });

/** Signed-in member changes their own password. Re-issues the cookie so this device stays signed in. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  const member = await currentMember();
  if (!member) return Response.json({ error: 'Please sign in again.' }, { status: 401 });
  const body = await readJson(request);
  if (body.response) return body.response;
  const parsed = schema.safeParse(body.data);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message || 'Please check the form.' }, { status: 400 });
  try {
    if (!await checkPassword(parsed.data.current, member.password_hash)) return Response.json({ error: 'Your current password is incorrect.' }, { status: 401 });
    const hash = await hashPassword(parsed.data.password);
    await setMemberPassword(member.id, hash);
    (await cookies()).set(MEMBER_COOKIE, createMemberSession(member.id, hash), memberCookieOptions());
    return Response.json({ ok: true }, noStore);
  } catch (error) {
    console.error('Password change failed', error);
    return Response.json({ error: 'Could not update the password right now.' }, { status: 503 });
  }
}
