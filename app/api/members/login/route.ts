import { cookies } from 'next/headers';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { sameOrigin } from '@/lib/data';
import { allowLoginAttempt, ensureSchemaOnce } from '@/lib/database';
import { readJson, noStore } from '@/lib/request';
import { memberByEmail, publicMember, touchLogin } from '@/lib/members';
import { checkPassword, createMemberSession, memberAuthConfigured, memberCookieOptions, MEMBER_COOKIE } from '@/lib/member-session';

export const runtime = 'nodejs';
const schema = z.object({ email: z.string().trim().email().max(254).transform((s) => s.toLowerCase()), password: z.string().min(1).max(256) });

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  if (!memberAuthConfigured()) return Response.json({ error: 'Member sign in is not configured yet.' }, { status: 503 });
  const body = await readJson(request);
  if (body.response) return body.response;
  const parsed = schema.safeParse(body.data);
  if (!parsed.success) return Response.json({ error: 'Enter your email and password.' }, { status: 400 });
  const { email, password } = parsed.data;
  try {
    await ensureSchemaOnce();
    const key = 'member:' + createHash('sha256').update(email).digest('hex').slice(0, 40);
    if (!await allowLoginAttempt(Date.now(), key, 10)) return Response.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429, headers: { 'Retry-After': '900' } });
    const member = await memberByEmail(email);
    if (!member || !await checkPassword(password, member.password_hash)) return Response.json({ error: 'Email or password is incorrect.' }, { status: 401 });
    if (member.status === 'blocked') return Response.json({ error: 'This account is paused. Please contact the Agentix team.' }, { status: 403 });
    await touchLogin(member.id);
    (await cookies()).set(MEMBER_COOKIE, createMemberSession(member.id, member.password_hash), memberCookieOptions());
    return Response.json({ member: publicMember(member) }, noStore);
  } catch (error) {
    console.error('Member sign-in failed', error);
    return Response.json({ error: 'Sign in is temporarily unavailable.' }, { status: 503 });
  }
}
