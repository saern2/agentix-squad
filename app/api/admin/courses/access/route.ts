import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/data';
import { readJson, noStore } from '@/lib/request';
import { courseById, grantAccess, parseEmails, revokeAccess } from '@/lib/members';

export const runtime = 'nodejs';
const denied = () => Response.json({ error: 'Administrator access required.' }, { status: 403 });

/** POST { courseId, emails } → grants access; emails may be comma, space or newline separated. */
export async function POST(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return denied();
  const body = await readJson(request, 64 * 1024);
  if (body.response) return body.response;
  const parsed = z.object({ courseId: z.string().uuid(), emails: z.string().max(60000) }).safeParse(body.data);
  if (!parsed.success) return Response.json({ error: 'Invalid request.' }, { status: 400 });
  const emails = parseEmails(parsed.data.emails);
  if (!emails.length) return Response.json({ error: 'Enter at least one valid email address.' }, { status: 400 });
  try {
    if (!await courseById(parsed.data.courseId)) return Response.json({ error: 'Course not found.' }, { status: 404 });
    const added = await grantAccess(parsed.data.courseId, emails);
    return Response.json({ ok: true, added, skipped: emails.length - added }, noStore);
  } catch (error) { console.error(error); return Response.json({ error: 'Access could not be saved. Please retry.' }, { status: 503 }); }
}

/** DELETE { id } → removes one access row. */
export async function DELETE(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return denied();
  const body = await readJson(request);
  if (body.response) return body.response;
  const parsed = z.object({ id: z.string().uuid() }).safeParse(body.data);
  if (!parsed.success) return Response.json({ error: 'Invalid request.' }, { status: 400 });
  try {
    if (!await revokeAccess(parsed.data.id)) return Response.json({ error: 'Access entry not found.' }, { status: 404 });
    return Response.json({ ok: true }, noStore);
  } catch (error) { console.error(error); return Response.json({ error: 'Access could not be removed. Please retry.' }, { status: 503 }); }
}
