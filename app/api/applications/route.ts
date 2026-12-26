import { after } from 'next/server';
import { database, sameOrigin } from '@/lib/data';
import { check, clean, notReady, REVIEW_HOURS, referenceOf, storyOf, summary, toWebhookPayload, type Answers } from '@/lib/application';
import { noStore, readJson } from '@/lib/request';
import { ensureSchemaOnce } from '@/lib/database';
import { allowForm, tooMany } from '@/lib/limits';
import { unsign } from '@/lib/links';
import { emailProvider, sendEmail } from '@/lib/email';
import { received } from '@/lib/email-templates';
import { subscribe } from '@/lib/subscribers';
import { count } from '@/lib/count';

export const runtime = 'nodejs';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fail = (error: string, status = 400, extra = {}) => Response.json({ error, ...extra }, { status, ...noStore });

/** Forward one application to the n8n webhook (Google Sheet + email to the team). 8 s timeout. */
async function forwardToN8n(payload: Record<string, string>) {
  const url = process.env.N8N_WEBHOOK_URL;
  if (!url) return false;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(process.env.N8N_WEBHOOK_SECRET ? { 'X-Agentix-Secret': process.env.N8N_WEBHOOK_SECRET } : {}) },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`n8n responded ${response.status}`);
  return true;
}
const forward = (id: string, a: Answers, source: string) => forwardToN8n(toWebhookPayload(id, a, source)).catch((error) => { console.error('Application webhook failed', error instanceof Error ? error.message : error); return false; });

function siteHost(request: Request) {
  try { return new URL(process.env.APP_URL || request.url).host; } catch { return new URL(request.url).host; }
}
/** Where the visitor came from: campaign tags, landing page and referring site, as short plain text. */
function origins(input: unknown) {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>, out: Record<string, string> = {};
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'landing', 'referrer']) if (typeof o[k] === 'string' && o[k]) out[k] = (o[k] as string).slice(0, 120);
  return out;
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail('Request not allowed.', 403);
  const body = await readJson(request, 12000);
  if (body.response) return body.response;
  const data = (body.data ?? {}) as Record<string, unknown>;
  const id = String(data.id ?? '');
  if (!UUID.test(id)) return fail('Reload the page and try again. Your answers are kept.');
  if (data.website) return Response.json({ reference: referenceOf(id), emailed: false, decideBy: Date.now() + REVIEW_HOURS * 3600_000 }, { status: 201, ...noStore }); // honeypot: pretend success

  const started = Number(unsign('apply-start', data.started)), now = Date.now();
  if (!started || now - started > 7 * 86_400_000) return fail('This page has been open for a long time. Reload it and submit again. Your answers are kept.');
  if (now - started < 4000) return fail('That was very quick. Wait a few seconds and submit again.');

  const a = clean(data.answers), errors = check(a);
  if (Object.keys(errors).length) return fail('Please check the marked answers.', 400, { errors });

  const decideBy = now + REVIEW_HOURS * 3600_000, source = siteHost(request);
  const [first, ...rest] = a.fullName.split(' ');
  let stored = false;
  try {
    await ensureSchemaOnce();
    // A retry of a saved application returns the same reference and sends nothing twice.
    const known = await database().prepare('SELECT decide_by FROM applications WHERE id=?').bind(id).first<{ decide_by: number }>();
    if (known) return Response.json({ reference: referenceOf(id), emailed: !!emailProvider(), decideBy: Number(known.decide_by) }, { status: 201, ...noStore });
    if (!await allowForm('apply', a.email)) return tooMany();
    const { conduct: _c, weekly, ...answers } = a; void _c;
    const details = JSON.stringify({ answers, weekly, origins: origins(data.origins) });
    await database().prepare(
      'INSERT INTO applications (id,name,email,role,experience,story,motivation,goals,example,contribution,commitment,consent_at,status,notes,created_at,first_name,last_name,phone,country,pathway,scholarship_reason,details,decide_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    ).bind(id, a.fullName, a.email, '', summary(a)[0].value, storyOf(a), '', '', '', '', '', now, 'new', '', now, first, rest.join(' '), a.whatsapp, a.country, a.pathway, '', details, decideBy).run();
    stored = true;
  } catch (error) {
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') return Response.json({ reference: referenceOf(id), emailed: !!emailProvider(), decideBy }, { status: 201, ...noStore });
    console.error('Application database save failed', error);
  }

  // If our own copy failed, the Google Sheet is the only one, so the applicant waits for it.
  if (!stored && !await forward(id, a, source)) return fail('We could not send your application just now. Your answers are still here, please try again.', 503);
  after(async () => {
    if (stored) await forward(id, a, source);
    await sendEmail('received', a.email, received(id, a, decideBy), id);
    if (a.weekly) await subscribe(a.email, a.goal, a.level).catch(() => console.error('Weekly sign-up from an application failed.'));
    await count('apply_submit', a.pathway + (notReady(a) ? ':not_ready' : ''));
    if (a.pathway === 'scholarship') await count('scholarship_submit');
  });
  return Response.json({ reference: referenceOf(id), emailed: !!emailProvider(), decideBy }, { status: 201, ...noStore });
}
