import { cookies } from 'next/headers';
import { sameOrigin } from '@/lib/data';
import { memberCookieOptions, MEMBER_COOKIE } from '@/lib/member-session';

async function clear() { (await cookies()).set(MEMBER_COOKIE, '', memberCookieOptions(0)); }
const back = () => new Response(null, { status: 303, headers: { Location: '/login', 'Cache-Control': 'no-store' } });

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  await clear();
  return back();
}
/** Plain link support (e.g. typed in the address bar). Signing out is harmless, so no CSRF check. */
export async function GET() { await clear(); return back(); }
