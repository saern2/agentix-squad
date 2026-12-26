import { price, terms } from './offer.ts';
import { facts, paymentsOpen } from './facts.ts';
import { referenceOf, summary, type Answers, type Decision } from './application.ts';

/** Every email the site sends, as plain text. Prices and terms come from lib/offer.ts. */
export type Message = { subject: string; text: string };

const first = (name: string) => name.trim().split(/\s+/)[0] || 'there';
/** Echoed answers must not carry links: the form can be filled in with someone else's address. */
const unlink = (s: string) => s.replace(/(?:https?:\/\/|www\.)\S+/gi, '[link]').replace(/\b[\w-]+\.(?:com|net|org|io|co|app|dev|xyz|info|ru|top|site|online)\b\S*/gi, '[link]');
const contact = () => (facts.supportEmail.value ? `Reply to this email or write to ${facts.supportEmail.value} and a person will answer.` : 'Reply to this email and a person will answer.');
const sign = 'Agentix Squad';
/** `byHand`: no email service is connected, so the site cannot send a new link by itself. */
const expired = (byHand?: boolean) => (byHand ? 'If the link has expired, reply to this email and we will send you a new one.' : 'If the link has expired, use “Forgot password” on the sign-in page to get a new one.');
const build = (subject: string, parts: (string | false | undefined)[]): Message => ({ subject, text: [...parts.filter(Boolean), sign].join('\n\n') });

export function deadline(at: number, timezone: string) {
  const o = { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' } as const;
  try { return new Intl.DateTimeFormat('en-GB', { ...o, timeZone: timezone }).format(at); } catch { return new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' }).format(at); }
}

export function received(id: string, a: Answers, decideBy: number): Message {
  return build(`We have your application (${referenceOf(id)})`, [
    `Hi ${first(unlink(a.fullName))},`,
    `Your application to Agentix Squad has arrived. Your reference is ${referenceOf(id)}.`,
    `A person reads it and replies to this address by ${deadline(decideBy, a.timezone)}, whatever the decision. There is nothing to pay now.`,
    `In 90 days you want to have built this:\n“${unlink(a.build)}”`,
    'What happens next\n1. We read your answers.\n2. We email you the decision.\n3. If you are approved, that email says how to join.',
    `Your answers\n${summary(a).filter((r) => r.field !== 'need').map((r) => `${r.label}: ${unlink(r.value)}`).join('\n')}`,
    contact(),
    'If you did not apply, someone typed your address by mistake. Reply and we will delete it.',
  ]);
}

export const decisionTitles: Record<Decision, string> = { accept_paid: 'Accept on the annual plan', accept_scholarship: 'Accept on a scholarship', waitlist: 'Waitlist', decline: 'Not this time', delay: 'Tell them we need more time' };

/** `link` opens the member account (scholarship). `note` is the reviewer's own line, always shown to the applicant. */
export function decided(decision: Decision, a: { id: string; name: string; build: string; timezone: string }, o: { note?: string; link?: string; decideBy?: number; byHand?: boolean }): Message {
  const hi = `Hi ${first(a.name)},`, note = o.note?.trim(), goal = `You told us what you want to have built in 90 days:\n“${a.build}”`, ref = referenceOf(a.id);
  switch (decision) {
    case 'accept_paid': return build('You are approved for Agentix Squad', [hi, 'A person read your application and approved it. Welcome.', goal, note,
      `The annual plan\n${terms.billing}\n${terms.guarantee}\n${terms.renewal}\n${terms.cancellation}`,
      paymentsOpen ? 'Next step\nWe send your payment link in a separate email. The full terms are shown before any card details. Your member area opens once you have joined.' : 'Next step\nThere is nothing to pay now. We are not taking payments yet. We email you when payment opens, with the full terms, and you decide then. Your member area opens once you have joined.', contact()]);
    case 'accept_scholarship': return build('Your Agentix Squad scholarship is approved', [hi, 'A person read your application and approved your scholarship. Welcome.', goal, note,
      `The scholarship\n${facts.scholarshipCoverage.value ? `It covers ${facts.scholarshipCoverage.value}. ` : ''}${terms.scholarshipLength}\nWe expect what we expect of every member: take part, give feedback, finish things.\n${terms.scholarshipPromise}`,
      `Next step\nAccept the terms and choose a password for your member account. The link works once and expires in 7 days:\n${o.link}`,
      expired(o.byHand), contact()]);
    case 'waitlist': return build('Your Agentix Squad application: waitlist', [hi, 'A person read your application. We cannot offer you a place right now, and we would like to keep your application open.', note,
      'You do not need to do anything. We email you if that changes, and you can apply again whenever your situation or your project moves on.', contact()]);
    case 'decline': return build('Your Agentix Squad application', [hi, 'A person read your application. We are not offering you a place this time.', note,
      'You are welcome to apply again, for example once you have started building something you can show.', contact()]);
    case 'delay': return build(`Your application needs a little longer (${ref})`, [hi, 'We said we would reply by now, and we need more time to read your application properly. Nothing is wrong with it.', note,
      o.decideBy ? `We will reply by ${deadline(o.decideBy, a.timezone)}.` : undefined, contact()]);
  }
}

export const accountReady = (name: string, link: string, byHand = false): Message => build('Your Agentix Squad member account is ready', [`Hi ${first(name)},`, `Thank you for joining on the annual plan at ${price}. Choose a password to open your member account. The link works once and expires in 7 days:\n${link}`, expired(byHand), contact()]);
export const resetPassword = (name: string, link: string): Message => build('Choose a new password', [`Hi ${first(name)},`, `Use this link to choose a new password for your Agentix Squad account. It works once and expires in one hour:\n${link}`, 'If you did not ask for this, ignore this email. Your password stays as it is.']);
export const resumeDraft = (link: string): Message => build('Continue your Agentix Squad application', ['Hi,', `Your answers are saved. Continue here within 30 days:\n${link}`, 'After 30 days we delete them. Anyone with this link can read your answers, so do not forward it.', 'If you did not ask for this, ignore this email.']);
export const confirmWeekly = (link: string): Message => build('Confirm your weekly email', ['Hi,', `Confirm that you want the weekly Agentix Squad email: what members built, one useful workflow, and invites to open sessions.\n${link}`, 'If you did not ask for this, ignore this email. Without your confirmation we send nothing more.']);

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export function toHtml(text: string) {
  const p = text.split('\n\n').map((b) => `<p style="margin:0 0 18px">${esc(b).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" style="color:#1d56ad">${u}</a>`).replace(/\n/g, '<br>')}</p>`).join('');
  return `<!doctype html><html lang="en"><body style="margin:0;padding:24px;background:#fff;color:#111a28;font:16px/1.6 Arial,Helvetica,sans-serif"><div style="max-width:580px">${p}</div></body></html>`;
}
