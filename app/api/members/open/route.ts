import { courseById, currentMember, hasAccess, isApproved } from '@/lib/members';
import { isLmsOpen } from '@/lib/site-settings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/members/open?id=<course> → 302 to the Google Drive link when this member has access. */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id') || '';
  const back = (reason: string) => new Response(null, { status: 303, headers: { Location: `/learn?${reason}=1`, 'Cache-Control': 'no-store' } });
  if (!/^[0-9a-f-]{36}$/i.test(id)) return back('missing');
  const member = await currentMember();
  if (!member) return new Response(null, { status: 303, headers: { Location: '/login', 'Cache-Control': 'no-store' } });
  if (!await isLmsOpen()) return back('closed');
  if (!isApproved(member)) return back('pending');
  try {
    const course = await courseById(id);
    if (!course || !course.is_published) return back('missing');
    if (!await hasAccess(course.id, member.email)) return back('locked');
    return new Response(null, { status: 302, headers: { Location: course.drive_url, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
  } catch (error) { console.error('Course open failed', error); return back('error'); }
}
