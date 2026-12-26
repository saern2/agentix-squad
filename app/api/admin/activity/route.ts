import { database, isAdmin } from '@/lib/data';
import { noStore } from '@/lib/request';
import { emailProvider } from '@/lib/email';

export const runtime = 'nodejs';
/** Last 30 days of funnel counts, recent emails and the latest admin actions. */
export async function GET() {
  if (!await isAdmin()) return Response.json({ error: 'Administrator access required.' }, { status: 403 });
  try {
    const db = database(), since = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
    const [events, emails, log, subs] = await Promise.all([
      db.prepare('SELECT name,detail,CAST(SUM(n) AS SIGNED) AS n FROM event_counts WHERE day>=? GROUP BY name,detail ORDER BY name,n DESC').bind(since).all(),
      db.prepare('SELECT id,kind,recipient,status,error,created_at FROM emails ORDER BY created_at DESC LIMIT 30').all(),
      db.prepare('SELECT id,at,action,target,detail FROM audit_log ORDER BY id DESC LIMIT 60').all(),
      db.prepare("SELECT COUNT(*) AS n FROM subscribers WHERE status='confirmed'").first<{ n: number }>(),
    ]);
    return Response.json({ provider: emailProvider(), events: events.results, emails: emails.results, log: log.results, subscribers: Number(subs?.n ?? 0) }, noStore);
  } catch (error) { console.error(error); return Response.json({ error: 'Activity is temporarily unavailable.' }, { status: 503 }); }
}
