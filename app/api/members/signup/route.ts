import { cookies } from 'next/headers';
import { z } from 'zod';
import { sameOrigin } from '@/lib/data';
import { readJson, noStore } from '@/lib/request';
import { ensureSchemaOnce } from '@/lib/database';
import { createMember, memberByEmail, publicMember } from '@/lib/members';
import { createMemberSession, hashPassword, memberAuthConfigured, memberCookieOptions, MEMBER_COOKIE } from '@/lib/member-session';

export const runtime = 'nodejs';
const schema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name.').max(120),
  email: z.string().trim().email('Enter a valid email address.').max(254).transform((s) => s.toLowerCase()),
  password: z.string().min(8, 'Use at least 8 characters for your password.').max(256),
});

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  if (!memberAuthConfigured()) return Response.json({ error: 'Member accounts are not configured yet.' }, { status: 503 });
  const body = await readJson(request);
  if (body.response) return body.response;
  const parsed = schema.safeParse(body.data);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message || 'Please check the form.' }, { status: 400 });
  const d = parsed.data;
  try {
    await ensureSchemaOnce();
    if (await memberByEmail(d.email)) return Response.json({ error: 'There is already an account with this email. Try signing in.' }, { status: 409 });
    const member = await createMember({ email: d.email, fullName: d.fullName, passwordHash: await hashPassword(d.password) });
    (await cookies()).set(MEMBER_COOKIE, createMemberSession(member.id, member.password_hash), memberCookieOptions());
    return Response.json({ member: publicMember(member) }, { status: 201, ...noStore });
  } catch (error) {
    console.error('Member sign-up failed', error);
    return Response.json({ error: 'We could not create your account just now. Please try again.' }, { status: 503 });
  }
}
