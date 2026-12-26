import { randomUUID } from 'node:crypto';
import { database } from './database';
import { facts } from './facts';
import type { Message } from './email-templates';
import { toHtml } from './email-templates';

/**
 * Sends one email through Resend (RESEND_API_KEY + EMAIL_FROM) or through the n8n
 * workflow in n8n/agentix-emails-workflow.json (N8N_EMAIL_WEBHOOK_URL + N8N_WEBHOOK_SECRET).
 * Resend wins when both are set. Every attempt is recorded, without its content.
 */
export function emailProvider(): 'resend' | 'n8n' | null {
  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) return 'resend';
  // Without a secret that webhook would let anyone send mail as Agentix Squad.
  if (process.env.N8N_EMAIL_WEBHOOK_URL && process.env.N8N_WEBHOOK_SECRET) return 'n8n';
  return null;
}

async function deliver(id: string, to: string, m: Message) {
  const provider = emailProvider(), replyTo = facts.supportEmail.value ?? undefined;
  if (!provider) throw new Error('No email service is connected.');
  const [url, headers, body] = provider === 'resend'
    ? ['https://api.resend.com/emails', { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Idempotency-Key': id }, { from: process.env.EMAIL_FROM, to: [to], reply_to: replyTo, subject: m.subject, text: m.text, html: toHtml(m.text) }] as const
    : [process.env.N8N_EMAIL_WEBHOOK_URL!, { 'X-Agentix-Secret': process.env.N8N_WEBHOOK_SECRET! }, { id, to, replyTo, subject: m.subject, text: m.text, html: toHtml(m.text) }] as const;
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`${provider} responded ${r.status}`);
}

/** Never throws. Returns whether the email service accepted the message. */
export async function sendEmail(kind: string, to: string, message: Message, applicationId: string | null = null): Promise<boolean> {
  const id = randomUUID();
  let error = '';
  try { await deliver(id, to, message); }
  catch (e) { error = (e instanceof Error ? e.message : 'Unknown error').slice(0, 300); console.error(`Email "${kind}" was not sent: ${error}`); }
  try {
    await database().prepare('INSERT INTO emails (id,kind,recipient,application_id,status,error,created_at) VALUES (?,?,?,?,?,?,?)')
      .bind(id, kind, to, applicationId, error ? 'failed' : 'sent', error, Date.now()).run();
  } catch { console.error('Email record could not be saved.'); }
  return !error;
}
