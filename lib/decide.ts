import { randomBytes } from 'node:crypto';
import { database } from './database';
import { audit } from './audit';
import { count } from './count';
import { createLink } from './links';
import { hashPassword } from './member-session';
import { createMember, memberByEmail, setMemberStatus } from './members';
import { emailProvider, sendEmail } from './email';
import { accountReady, decided, type Message } from './email-templates';
import { referenceOf, REVIEW_HOURS, type Answers, type Decision } from './application';

export type Row = { id: string; name: string; email: string; phone: string; country: string; status: string; details: string | null; accepted_as: string | null; decide_by: number | null };
export const applicationRow = (id: string) => database().prepare('SELECT id,name,email,phone,country,status,details,accepted_as,decide_by FROM applications WHERE id=?').bind(id).first<Row>();
export class Refused extends Error {}

const facts = (row: Row) => { const a = JSON.parse(row.details || '{}').answers as Answers; return { id: row.id, name: row.name, build: a.build, timezone: a.timezone }; };
export const preview = (row: Row, decision: Decision, note: string): Message => decided(decision, facts(row), { note, byHand: !emailProvider(), link: emailProvider() ? '[private link, created when you send]' : '[private link, created when you save]', decideBy: Date.now() + REVIEW_HOURS * 3600_000 });

/** Creates (or approves) the member account and returns a single-use link to choose a password. */
async function openAccount(row: Row, kind: 'invite' | 'invite_scholarship') {
  let member = await memberByEmail(row.email);
  if (member?.status === 'blocked') throw new Refused('This person’s member account is paused. Unpause it in Members first.');
  // Nobody knows this first password: the account opens only through the emailed link.
  member ??= await createMember({ email: row.email, fullName: row.name, phone: row.phone, country: row.country, passwordHash: await hashPassword(randomBytes(32).toString('hex')) });
  await setMemberStatus(member.id, 'approved');
  await database().prepare('UPDATE applications SET member_id=? WHERE id=?').bind(member.id, row.id).run();
  return createLink(kind, member.id);
}

export type Told = { emailed: boolean; /** Set when no email service is connected: the administrator sends this. */ byHand?: Message & { to: string } };
/** Emails the applicant, or hands the exact message to the administrator to send. */
async function tell(kind: string, row: Row, m: Message): Promise<Told & { note: string }> {
  if (!emailProvider()) return { emailed: false, byHand: { to: row.email, ...m }, note: 'to send by hand' };
  const emailed = await sendEmail(kind, row.email, m, row.id);
  return { emailed, note: emailed ? 'emailed' : 'email failed' };
}

/** Saves the decision, opens the account if it includes one, then tells the applicant. */
export async function decide(row: Row, decision: Decision, note: string): Promise<Told> {
  if (row.status === 'accepted' && decision !== `accept_${row.accepted_as}`) throw new Refused('This person is already accepted. To end their access, pause them in Members.');
  const now = Date.now(), db = database(), byHand = !emailProvider();
  if (decision === 'delay') {
    const decideBy = Math.max(now, Number(row.decide_by) || 0) + REVIEW_HOURS * 3600_000;
    await db.prepare('UPDATE applications SET decide_by=? WHERE id=?').bind(decideBy, row.id).run();
    const { note: log, ...told } = await tell('delay', row, decided('delay', facts(row), { note, decideBy }));
    await audit('application.delay', referenceOf(row.id), log);
    return told;
  }
  const link = decision === 'accept_scholarship' ? await openAccount(row, 'invite_scholarship') : undefined;
  const status = decision === 'waitlist' ? 'waitlisted' : decision === 'decline' ? 'declined' : 'accepted';
  const as = decision === 'accept_paid' ? 'paid' : decision === 'accept_scholarship' ? 'scholarship' : null;
  await db.prepare('UPDATE applications SET status=?, accepted_as=?, decided_at=? WHERE id=?').bind(status, as, now, row.id).run();
  const { note: log, ...told } = await tell(decision, row, decided(decision, facts(row), { note, link, byHand }));
  await audit(`application.${decision}`, referenceOf(row.id), log);
  await count('decision_sent', decision);
  return told;
}

/** Until checkout exists (Phase 4): the administrator opens an annual member's account after receiving payment. */
export async function openPaidAccount(row: Row): Promise<Told> {
  if (row.status !== 'accepted' || row.accepted_as !== 'paid') throw new Refused('Accept this person on the annual plan first.');
  const { note: log, ...told } = await tell('account', row, accountReady(row.name, await openAccount(row, 'invite'), !emailProvider()));
  await audit('application.account_opened', referenceOf(row.id), log);
  return told;
}
