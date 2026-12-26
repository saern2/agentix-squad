import { cookies } from 'next/headers';
import { z } from 'zod';
import { sameOrigin } from '@/lib/data';
import { readJson, noStore } from '@/lib/request';
import { allowLoginAttempt, ensureSchemaOnce, memberAttemptKey } from '@/lib/database';
import { phoneSchema } from '@/lib/application';
import { createMember, memberByEmail, publicMember, updateMemberContact } from '@/lib/members';
import { checkPassword, createMemberSession, hashPassword, memberAuthConfigured, memberCookieOptions, MEMBER_COOKIE } from '@/lib/member-session';

export const runtime = 'nodejs';
const schema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name.').max(120),
  email: z.string().trim().email('Enter a valid email address.').max(254).transform((s) => s.toLowerCase()),
  password: z.string().min(8, 'Use at least 8 characters for your password.').max(256),
  phone: phoneSchema.optional().or(z.literal('')),
  country: z.string().trim().max(100).optional(),
});

/**
 * Creates a member account (question 1 of the application, or the /login form).
 * If the email already exists and the password matches, signs that member in
 * instead, so an applicant who comes back is never blocked by "already exists".
 */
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
    const existing = await memberByEmail(d.email);
    if (existing) {
      // This branch checks a password, so it counts against the same limit as /api/members/login.
      if (!await allowLoginAttempt(Date.now(), memberAttemptKey(d.email), 10)) return Response.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429, headers: { 'Retry-After': '900' } });
      if (!await checkPassword(d.password, existing.password_hash)) return Response.json({ error: 'There is already an account with this email, but that password is wrong. Sign in with your existing password.' }, { status: 409 });
      if (existing.status === 'blocked') return Response.json({ error: 'This account is paused. Please contact the Agentix team.' }, { status: 403 });
      if ((d.phone && d.phone !== existing.phone) || (d.country && d.country !== existing.country)) await updateMemberContact(existing.id, d.phone || existing.phone, d.country || existing.country);
      (await cookies()).set(MEMBER_COOKIE, createMemberSession(existing.id, existing.password_hash), memberCookieOptions());
      return Response.json({ member: publicMember(existing), existing: true }, noStore);
    }
    const member = await createMember({ email: d.email, fullName: d.fullName, passwordHash: await hashPassword(d.password), phone: d.phone || '', country: d.country || '' });
    (await cookies()).set(MEMBER_COOKIE, createMemberSession(member.id, member.password_hash), memberCookieOptions());
    return Response.json({ member: publicMember(member), existing: false }, { status: 201, ...noStore });
  } catch (error) {
    console.error('Member sign-up failed', error);
    return Response.json({ error: 'We could not create your account just now. Please try again.' }, { status: 503 });
  }
}
