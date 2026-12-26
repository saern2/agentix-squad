import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { database, getSettings, isAdmin, sameOrigin } from '@/lib/data';
import { openStatuses, referenceOf, statuses } from '@/lib/application';
import { isLmsOpen, setSetting } from '@/lib/site-settings';
import { ensureSchemaOnce } from '@/lib/database';
import { audit } from '@/lib/audit';
import { emailProvider } from '@/lib/email';

const denied = () => Response.json({ error: 'Administrator access required.' }, { status: 403 });
const filters = ['all', 'open', 'paid', 'scholarship', 'unsure', 'network'];

export async function GET(req: Request) {
  if (!await isAdmin()) return denied();
  try {
    await ensureSchemaOnce();
    const query = new URL(req.url).searchParams, raw = Number(query.get('page') || 0), page = Number.isInteger(raw) && raw >= 0 ? Math.min(raw, 100000) : 0;
    const filter = query.get('pathway') || 'all';
    if (!filters.includes(filter)) return Response.json({ error: 'Invalid pathway.' }, { status: 400 });
    const db = database(), undecided = "a.status IN ('new','reviewing','shortlisted')";
    const where = filter === 'open' ? undecided : "(? = 'all' OR a.pathway = ?)", args = filter === 'open' ? [] : [filter, filter];
    const [result, total] = await Promise.all([
      // Waiting for a decision: closest deadline first. Everything else: newest first.
      db.prepare(`SELECT a.*, (SELECT COUNT(*) FROM applications b WHERE b.email=a.email) AS from_same_email,
        (SELECT e.status FROM emails e WHERE e.application_id=a.id ORDER BY e.created_at DESC LIMIT 1) AS last_email
        FROM applications a WHERE ${where} ORDER BY ${filter === 'open' ? 'COALESCE(a.decide_by,a.created_at)' : 'a.created_at DESC'}, a.id DESC LIMIT 50 OFFSET ?`).bind(...args, page * 50).all(),
      db.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN a.status='new' THEN 1 ELSE 0 END) AS pending FROM applications a WHERE ${where}`).bind(...args).first(),
    ]);
    if (result.results.length) await audit('applications.viewed', filter, `page ${page + 1}`);
    return Response.json({ applications: result.results, counts: total, settings: await getSettings(), lmsOpen: await isLmsOpen(), emailReady: !!emailProvider(), page }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { console.error(e); return Response.json({ error: 'Applications are temporarily unavailable. Please retry.' }, { status: 503 }); }
}

const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('review'), id: z.string().uuid(), status: z.enum([...statuses, 'accepted']), notes: z.string().max(10000) }),
  z.object({ action: z.literal('email_sent'), id: z.string().uuid() }),
  z.object({ action: z.literal('delete_application'), id: z.string().uuid() }),
  z.object({ action: z.literal('settings'), headline: z.string().trim().min(3).max(50), description: z.string().trim().min(10).max(260) }),
  z.object({ action: z.literal('lms'), open: z.boolean() }),
]);

export async function PATCH(req: Request) {
  if (!sameOrigin(req) || !await isAdmin()) return denied();
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return Response.json({ error: 'Please check the values and try again.' }, { status: 400 });
    const d = parsed.data, db = database();
    switch (d.action) {
      case 'lms':
        await setSetting('lms_open', d.open ? '1' : '0');
        await audit(d.open ? 'member_area.opened' : 'member_area.closed');
        return Response.json({ ok: true, lmsOpen: d.open });
      case 'email_sent': {
        const sent = await db.prepare("UPDATE applications SET selection_email_sent_at=? WHERE id=? AND pathway='scholarship' AND status='scholarship_selected'").bind(Date.now(), d.id).run();
        if (!sent.meta.changes) return Response.json({ error: 'Select a scholarship applicant first.' }, { status: 409 });
        await audit('application.marked_emailed', referenceOf(d.id));
        return Response.json({ ok: true });
      }
      case 'review': {
        const row = await db.prepare('SELECT pathway,status,(details IS NOT NULL) AS current FROM applications WHERE id=?').bind(d.id).first<{ pathway: string; status: string; current: number }>();
        if (!row) return Response.json({ error: 'Application not found.' }, { status: 404 });
        if (d.status === 'scholarship_selected' && row.pathway !== 'scholarship') return Response.json({ error: 'Scholarship selection applies only to scholarship applications.' }, { status: 400 });
        if (row.status === 'accepted' && d.status !== 'accepted') return Response.json({ error: 'This person is already accepted. Refresh the list. To end their access, pause them in Members.' }, { status: 409 });
        // The applicant is told about every decision, so it cannot be set quietly from here.
        if (d.status !== row.status && (row.current ? !openStatuses.includes(d.status) : d.status === 'accepted')) return Response.json({ error: 'Use the decision buttons, so the applicant is told.' }, { status: 409 });
        await db.prepare('UPDATE applications SET status = ?, notes = ? WHERE id = ?').bind(d.status, d.notes, d.id).run();
        await audit('application.reviewed', referenceOf(d.id), row.status === d.status ? 'notes' : `${row.status} to ${d.status}`);
        return Response.json({ ok: true });
      }
      case 'delete_application': {
        await db.prepare('DELETE FROM emails WHERE application_id=?').bind(d.id).run();
        const gone = await db.prepare('DELETE FROM applications WHERE id=?').bind(d.id).run();
        if (!gone.meta.changes) return Response.json({ error: 'Application not found.' }, { status: 404 });
        await audit('application.deleted', referenceOf(d.id));
        return Response.json({ ok: true });
      }
      case 'settings':
        await db.prepare('INSERT INTO settings (id,headline,description) VALUES (4,?,?) ON DUPLICATE KEY UPDATE headline=VALUES(headline),description=VALUES(description)').bind(d.headline, d.description).run();
        revalidatePath('/');
        await audit('homepage.edited');
        return Response.json({ ok: true });
    }
  } catch (e) { console.error(e); return Response.json({ error: 'Your changes could not be saved. Please retry.' }, { status: 503 }); }
}
