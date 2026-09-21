import { database, sameOrigin } from '@/lib/data';
import { applicationSchema, toWebhookPayload } from '@/lib/application';
import { readJson } from '@/lib/request';
import { ensureSchemaOnce } from '@/lib/database';

export const runtime = 'nodejs';

/** Forward one application to the n8n webhook (Google Sheet + email). Best effort, 8 s timeout. */
async function forwardToN8n(payload: Record<string, string>) {
  const url = process.env.N8N_WEBHOOK_URL;
  if (!url) return { sent: false, reason: 'N8N_WEBHOOK_URL is not set' };
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(process.env.N8N_WEBHOOK_SECRET ? { 'X-Agentix-Secret': process.env.N8N_WEBHOOK_SECRET } : {}) },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`n8n responded ${response.status}`);
  return { sent: true };
}

/** Public host name for the `source` column: APP_URL when set (reverse proxies rewrite request.url). */
function siteHost(request: Request) {
  try { return new URL(process.env.APP_URL || request.url).host; } catch { return new URL(request.url).host; }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  const body = await readJson(request, 12000);
  if (body.response) return body.response;
  const parsed = applicationSchema.safeParse(body.data);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message || 'Please check your answers.' }, { status: 400 });
  const d = parsed.data;
  if (d.website) return Response.json({ reference: d.submissionId }, { status: 201 }); // honeypot: pretend success

  const now = Date.now();
  const [first, ...rest] = d.fullName.split(/\s+/);
  const payload = toWebhookPayload(d, siteHost(request));

  // 1. Keep our own copy (idempotent on submissionId, so a retry never duplicates).
  let stored = false;
  try {
    await ensureSchemaOnce();
    await database().prepare(
      'INSERT INTO applications (id,name,email,role,experience,story,motivation,goals,example,contribution,commitment,consent_at,status,notes,created_at,first_name,last_name,phone,country,pathway,scholarship_reason) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE id=id',
    ).bind(d.submissionId, d.fullName, d.email, '', d.experience, d.story, '', '', '', '', '', now, 'new', '', now, first, rest.join(' '), d.phone, d.country, d.pathway, '').run();
    stored = true;
  } catch (error) { console.error('Application database save failed', error); }

  // 2. Send it through n8n → Google Sheet + email.
  let forwarded = false;
  try { forwarded = (await forwardToN8n(payload)).sent; }
  catch (error) { console.error('Application webhook failed', error); }

  if (!stored && !forwarded) return Response.json({ error: 'We could not send your application just now. Your answers are still here, please try again.' }, { status: 503 });
  return Response.json({ reference: d.submissionId }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
}
