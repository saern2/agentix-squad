import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { database } from './database';

/**
 * Two-step sign-in for the administrator: six-digit codes from an authenticator app
 * (RFC 6238) and single-use recovery codes. The secret is encrypted with SESSION_SECRET.
 */
const KEY = 'admin_mfa', STEP = 30_000, B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
type State = { on: boolean; secret: string; last: number; recovery: string[] };

export function base32(bytes: Buffer) {
  let bits = '', out = '';
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  for (let i = 0; i < bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
  return out;
}
export function codeAt(secret: Buffer, counter: number) {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(counter));
  const h = createHmac('sha1', secret).update(msg).digest(), o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
/** The matching time step, one step of clock drift allowed, or null. Steps up to `last` were already used. */
export function matchCode(secret: Buffer, code: string, last: number, now = Date.now()) {
  if (!/^\d{6}$/.test(code)) return null;
  const at = Math.floor(now / STEP);
  for (const c of [at, at - 1, at + 1]) if (c > last && timingSafeEqual(Buffer.from(codeAt(secret, c)), Buffer.from(code))) return c;
  return null;
}

const key = () => Buffer.from(hkdfSync('sha256', process.env.SESSION_SECRET || '', '', 'agentix-admin-mfa', 32));
export function seal(secret: Buffer) { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv); return Buffer.concat([iv, c.update(secret), c.final(), c.getAuthTag()]).toString('base64'); }
export function open(sealed: string) { const b = Buffer.from(sealed, 'base64'), d = createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12)); d.setAuthTag(b.subarray(-16)); return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]); }
const hashCode = (c: string) => createHash('sha256').update(c.toUpperCase().replace(/[^A-Z2-7]/g, '')).digest('hex');

/* Reads throw when the database is unavailable: "could not check" must never mean "not enabled". */
async function load() {
  const row = await database().prepare('SELECT v FROM app_settings WHERE k=?').bind(KEY).first<{ v: string }>();
  return row ? { raw: row.v, state: JSON.parse(row.v) as State } : null;
}
/** Saves only if nobody changed the row since it was read, so one code cannot be used twice in parallel. */
async function swap(raw: string, next: State) {
  return (await database().prepare('UPDATE app_settings SET v=?, updated_at=? WHERE k=? AND v=?').bind(JSON.stringify(next), Date.now(), KEY, raw).run()).meta.changes === 1;
}
export async function mfaStatus() { const s = await load(); return { enabled: !!s?.state.on, recoveryLeft: s?.state.on ? s.state.recovery.length : 0 }; }

export async function startMfa() {
  const secret = randomBytes(20), state: State = { on: false, secret: seal(secret), last: 0, recovery: [] };
  if ((await mfaStatus()).enabled) return null;
  await database().prepare('INSERT INTO app_settings (k,v,updated_at) VALUES (?,?,?) ON DUPLICATE KEY UPDATE v=VALUES(v), updated_at=VALUES(updated_at)').bind(KEY, JSON.stringify(state), Date.now()).run();
  return base32(secret);
}
/** Turns it on once the app shows a correct code. Returns the recovery codes, which are shown only now. */
export async function confirmMfa(code: string) {
  const s = await load(); if (!s || s.state.on) return null;
  const c = matchCode(open(s.state.secret), code, 0); if (c === null) return null;
  const codes = Array.from({ length: 8 }, () => base32(randomBytes(10)).replace(/(.{4})(?=.)/g, '$1-'));
  return await swap(s.raw, { ...s.state, on: true, last: c, recovery: codes.map(hashCode) }) ? codes : null;
}
export async function checkMfa(input: string) {
  const s = await load(); if (!s?.state.on) return true;
  const code = input.trim(), c = matchCode(open(s.state.secret), code.replace(/\s/g, ''), s.state.last);
  if (c !== null) return swap(s.raw, { ...s.state, last: c });
  const h = hashCode(code);
  return code.length >= 16 && s.state.recovery.includes(h) ? swap(s.raw, { ...s.state, recovery: s.state.recovery.filter((r) => r !== h) }) : false;
}
export async function disableMfa() { await database().prepare('DELETE FROM app_settings WHERE k=?').bind(KEY).run(); }
