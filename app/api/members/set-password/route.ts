import { cookies } from 'next/headers';
import { sameOrigin } from '@/lib/data';
import { noStore, readJson } from '@/lib/request';
import { cancelLinks, consumeLink, readLink } from '@/lib/links';
import { acceptScholarshipTerms, memberById, setMemberPassword } from '@/lib/members';
import { createMemberSession, hashPassword, memberCookieOptions, MEMBER_COOKIE } from '@/lib/member-session';

export const runtime = 'nodejs';
const expired = () => Response.json({ error: 'This link has expired or was already used. Use “Forgot password” on the sign-in page to get a new one.' }, { status: 410 });

/** Chooses a password with a single-use link from an email, then signs the member in. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  const body = await readJson(request, 2000);
  if (body.response) return body.response;
  const { token, password, acceptTerms } = (body.data ?? {}) as { token?: unknown; password?: unknown; acceptTerms?: unknown };
  if (typeof password !== 'string' || password.length < 8 || password.length > 256) return Response.json({ error: 'Use at least 8 characters for your password.' }, { status: 400 });
  try {
    const link = await readLink(token);
    if (!link || link.kind === 'draft') return expired();
    if (link.kind === 'invite_scholarship' && acceptTerms !== true) return Response.json({ error: 'Accept the scholarship terms to open your account.', needsTerms: true }, { status: 400 });
    const member = await memberById(link.subject);
    if (!member || member.status === 'blocked') return expired();
    const hash = await hashPassword(password);
    if (!await consumeLink(token as string)) return expired();
    await setMemberPassword(member.id, hash);
    if (link.kind === 'invite_scholarship') await acceptScholarshipTerms(member.id);
    await cancelLinks(member.id);
    (await cookies()).set(MEMBER_COOKIE, createMemberSession(member.id, hash), memberCookieOptions());
    return Response.json({ ok: true }, noStore);
  } catch (error) { console.error('Setting a password failed', error); return Response.json({ error: 'We could not save your password just now. Please try again.' }, { status: 503 }); }
}
