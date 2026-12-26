import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { database } from './database';
import { siteUrl } from './site';

/**
 * Links sent by email. Only a hash of each token is stored, and the token travels in the
 * part of the address after "#", which browsers never send to a server or a log.
 */
export type LinkKind = 'draft' | 'password' | 'invite' | 'invite_scholarship';
const DAY = 86_400_000;
const lifetimes: Record<LinkKind, number> = { draft: 30 * DAY, password: DAY / 24, invite: 7 * DAY, invite_scholarship: 7 * DAY };
const hash = (t: string) => createHash('sha256').update(t).digest('hex');
export const origin = () => (process.env.APP_URL || siteUrl).replace(/\/+$/, '');

export async function createLink(kind: LinkKind, subject: string, data: string | null = null, now = Date.now()) {
  const token = randomBytes(32).toString('base64url');
  await database().prepare('INSERT INTO email_links (token_hash,kind,subject,data,created_at,expires_at) VALUES (?,?,?,?,?,?)').bind(hash(token), kind, subject, data, now, now + lifetimes[kind]).run();
  return kind === 'draft' ? `${origin()}/apply#resume=${token}` : `${origin()}/set-password#${kind === 'invite_scholarship' ? 'scholarship' : 'token'}=${token}`;
}
export type LinkRow = { kind: LinkKind; subject: string; data: string | null };
export async function readLink(token: unknown, now = Date.now()): Promise<LinkRow | null> {
  if (typeof token !== 'string' || !/^[\w-]{43}$/.test(token)) return null;
  return database().prepare('SELECT kind,subject,data FROM email_links WHERE token_hash=? AND used_at IS NULL AND expires_at>?').bind(hash(token), now).first<LinkRow>();
}
/** True for exactly one caller, however many arrive at once. */
export async function consumeLink(token: string, now = Date.now()) {
  return (await database().prepare('UPDATE email_links SET used_at=? WHERE token_hash=? AND used_at IS NULL AND expires_at>?').bind(now, hash(token), now).run()).meta.changes === 1;
}
/** Older password links of a member stop working once a password has been chosen. */
export async function cancelLinks(memberId: string) {
  await database().prepare("UPDATE email_links SET used_at=? WHERE subject=? AND kind<>'draft' AND used_at IS NULL").bind(Date.now(), memberId).run();
}

/* Signed values that need no storage: the form's start time and the weekly email links. */
const signature = (purpose: string, value: string) => createHmac('sha256', process.env.SESSION_SECRET || '').update(`${purpose}:${value}`).digest('base64url');
export function sign(purpose: string, value: string) { if ((process.env.SESSION_SECRET || '').length < 32) return ''; return `${value}.${signature(purpose, value)}`; }
export function unsign(purpose: string, signed: unknown): string | null {
  if (typeof signed !== 'string' || signed.length > 200 || (process.env.SESSION_SECRET || '').length < 32) return null;
  const i = signed.lastIndexOf('.'), value = signed.slice(0, i), given = Buffer.from(signed.slice(i + 1)), expected = Buffer.from(signature(purpose, value));
  return i > 0 && given.length === expected.length && timingSafeEqual(given, expected) ? value : null;
}
