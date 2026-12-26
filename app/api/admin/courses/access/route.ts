import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/data';
import { readJson, noStore } from '@/lib/request';
import { audit } from '@/lib/audit';
import { approvedMemberEmails, courseById, grantAccess, parseEmails, revokeAccess, revokeAllAccess } from '@/lib/members';

export const runtime = 'nodejs';
const denied = () => Response.json({ error: 'Administrator access required.' }, { status: 403 });

/**
 * POST { courseId, emails }                → grants the listed emails (comma, space or newline separated)
 * POST { courseId, all: true, except? }    → grants every approved member, minus the `except` emails
 */
export async function POST(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return denied();
  const body = await readJson(request, 64 * 1024);
  if (body.response) return body.response;
  const parsed = z.object({ courseId: z.string().uuid(), emails: z.string().max(60000).optional(), all: z.boolean().optional(), except: z.string().max(60000).optional() }).safeParse(body.data);
  if (!parsed.success) return Response.json({ error: 'Invalid request.' }, { status: 400 });
  const { courseId, all, except } = parsed.data;
  try {
    if (!await courseById(courseId)) return Response.json({ error: 'Course not found.' }, { status: 404 });
    let emails: string[];
    let approved = 0;
    if (all) {
      const excluded = new Set(parseEmails(except || ''));
      const everyone = await approvedMemberEmails();
      approved = everyone.length;
      emails = everyone.filter((e) => !excluded.has(e));
      if (!emails.length) return Response.json({ error: approved ? 'Every approved member is on the except list.' : 'There are no approved members yet. Approve people under Members first.' }, { status: 400 });
    } else {
      emails = parseEmails(parsed.data.emails || '');
      if (!emails.length) return Response.json({ error: 'Enter at least one valid email address.' }, { status: 400 });
    }
    const added = await grantAccess(courseId, emails);
    await audit('course.access_granted', courseId, all ? `all approved, ${added} added` : `${added} added`);
    return Response.json({ ok: true, added, skipped: emails.length - added, total: all ? approved : emails.length, excluded: all ? approved - emails.length : 0 }, noStore);
  } catch (error) { console.error(error); return Response.json({ error: 'Access could not be saved. Please retry.' }, { status: 503 }); }
}

/**
 * DELETE { id }                 → removes one access row
 * DELETE { courseId, all: true } → removes everyone from that course
 */
export async function DELETE(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return denied();
  const body = await readJson(request);
  if (body.response) return body.response;
  const parsed = z.union([z.object({ id: z.string().uuid() }), z.object({ courseId: z.string().uuid(), all: z.literal(true) })]).safeParse(body.data);
  if (!parsed.success) return Response.json({ error: 'Invalid request.' }, { status: 400 });
  try {
    await audit('course.access_removed', 'courseId' in parsed.data ? parsed.data.courseId : parsed.data.id, 'courseId' in parsed.data ? 'everyone' : 'one person');
    if ('courseId' in parsed.data) return Response.json({ ok: true, removed: await revokeAllAccess(parsed.data.courseId) }, noStore);
    if (!await revokeAccess(parsed.data.id)) return Response.json({ error: 'Access entry not found.' }, { status: 404 });
    return Response.json({ ok: true }, noStore);
  } catch (error) { console.error(error); return Response.json({ error: 'Access could not be removed. Please retry.' }, { status: 503 }); }
}
