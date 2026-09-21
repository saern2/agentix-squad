import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);

export const MEMBER_COOKIE = 'agentix_member';
export const MEMBER_SESSION_SECONDS = 30 * 24 * 60 * 60; // 30 days

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET is not configured.');
  return s;
}
export function memberAuthConfigured() { try { secret(); return true; } catch { return false; } }

/* ---------- passwords (same scrypt format as the administrator hash) ---------- */
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const key = (await derive(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${key.toString('hex')}`;
}
export async function checkPassword(password: string, hash: string) {
  const [algorithm, salt, key] = hash.split(':');
  if (algorithm !== 'scrypt' || !/^[a-f0-9]{32}$/.test(salt || '') || !/^[a-f0-9]{128}$/.test(key || '')) return false;
  const candidate = (await derive(password, salt, 64)) as Buffer;
  return timingSafeEqual(candidate, Buffer.from(key, 'hex'));
}
export function temporaryPassword() {
  // 12 unambiguous characters, e.g. "K7mQ-2xWp-9tRz"
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const bytes = randomBytes(12);
  const chars = [...bytes].map((b) => alphabet[b % alphabet.length]);
  return `${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8).join('')}`;
}

/* ---------- signed cookie ---------- */
/** Version ties the cookie to the current password hash: a password change signs everyone out. */
export function passwordVersion(hash: string) { return createHash('sha256').update(hash).digest('hex').slice(0, 16); }

export function createMemberSession(memberId: string, hash: string, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ id: memberId, exp: now + MEMBER_SESSION_SECONDS * 1000, ver: passwordVersion(hash), nonce: randomBytes(12).toString('hex') })).toString('base64url');
  return body + '.' + createHmac('sha256', secret()).update(body).digest('base64url');
}

/** Returns the member id and password version carried by a valid, unexpired token; null otherwise. */
export function readMemberSession(token: string | undefined, now = Date.now()): { id: string; ver: string } | null {
  if (!token || token.length > 2048 || !memberAuthConfigured()) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const expected = createHmac('sha256', secret()).update(parts[0]).digest();
    const signature = Buffer.from(parts[1], 'base64url');
    if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) return null;
    const data = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (typeof data.id !== 'string' || typeof data.ver !== 'string' || !Number.isFinite(data.exp)) return null;
    if (data.exp <= now || data.exp > now + MEMBER_SESSION_SECONDS * 1000) return null;
    return { id: data.id, ver: data.ver };
  } catch { return null; }
}

export const memberCookieOptions = (maxAge = MEMBER_SESSION_SECONDS) => ({
  httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge,
});
