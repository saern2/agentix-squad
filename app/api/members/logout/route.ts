import { cookies } from 'next/headers';
import { sameOrigin } from '@/lib/data';
import { memberCookieOptions, MEMBER_COOKIE } from '@/lib/member-session';

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  (await cookies()).set(MEMBER_COOKIE, '', memberCookieOptions(0));
  return new Response(null, { status: 303, headers: { Location: '/login', 'Cache-Control': 'no-store' } });
}
