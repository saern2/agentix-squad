import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);
export const SESSION_COOKIE = 'agentix_admin';
export const SESSION_SECONDS = 8 * 60 * 60;
const HASH_PATTERN = /^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/;
/** True when ADMIN_PASSWORD_HASH is in the format printed by `npm run admin:password`. */
export function adminHashLooksValid() { return HASH_PATTERN.test((process.env.ADMIN_PASSWORD_HASH || '').trim()); }
function settings() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH, ADMIN_PASSWORD, SESSION_SECRET } = process.env;
  // Either a scrypt hash (preferred) or, as a fallback, the plain ADMIN_PASSWORD kept in the hosting secrets.
  const hash = (ADMIN_PASSWORD_HASH || '').trim();
  const plain = (ADMIN_PASSWORD || '').trim();
  if (!ADMIN_EMAIL || (!hash && !plain) || !SESSION_SECRET || SESSION_SECRET.length < 32)
    throw new Error('Administrator authentication is not configured.');
  return { email: ADMIN_EMAIL.trim().toLowerCase(), hash: hash || 'plain:' + plain, plain, secret: SESSION_SECRET };
}
export function authConfigured() { try { settings(); return true; } catch { return false; } }
export async function verifyPassword(email: string, password: string) {
  const config = settings();
  if (email.trim().toLowerCase() !== config.email) return false;
  if (HASH_PATTERN.test(config.hash)) {
    const [, salt, key] = config.hash.split(':');
    const candidate = await derive(password, salt, 64) as Buffer;
    return timingSafeEqual(candidate, Buffer.from(key, 'hex'));
  }
  // No valid hash: fall back to the plain ADMIN_PASSWORD, if provided.
  if (!config.plain || config.plain.length < 8) return false;
  const a = Buffer.from(password), b = Buffer.from(config.plain);
  return a.length === b.length && timingSafeEqual(a, b);
}
function fingerprint(hash: string) { return createHash('sha256').update(hash).digest('hex'); }
export function createSession(now = Date.now()) {
  const c = settings();
  const body = Buffer.from(JSON.stringify({ email: c.email, exp: now + SESSION_SECONDS * 1000, version: fingerprint(c.hash), nonce: randomBytes(16).toString('hex') })).toString('base64url');
  return body + '.' + createHmac('sha256', c.secret).update(body).digest('base64url');
}
export function validSession(token: string | undefined, now = Date.now()) {
  if (!token || token.length > 2048 || !authConfigured()) return false;
  try {
    const c = settings(), parts = token.split('.');
    if (parts.length !== 2) return false;
    const expected = createHmac('sha256', c.secret).update(parts[0]).digest();
    const signature = Buffer.from(parts[1], 'base64url');
    if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) return false;
    const data = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    return data.email === c.email && data.version === fingerprint(c.hash)
      && Number.isFinite(data.exp) && data.exp > now && data.exp <= now + SESSION_SECONDS * 1000;
  } catch { return false; }
}

/** Plain-language state of the admin credentials for /api/health (no secrets). */
export function adminConfigurationNote() {
  const hash = (process.env.ADMIN_PASSWORD_HASH || '').trim();
  const plain = (process.env.ADMIN_PASSWORD || '').trim();
  if (!process.env.ADMIN_EMAIL) return 'ADMIN_EMAIL is missing.';
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) return 'SESSION_SECRET is missing or shorter than 32 characters.';
  if (HASH_PATTERN.test(hash)) return 'ADMIN_PASSWORD_HASH is a valid scrypt hash; sign in with the password it was generated from.';
  if (plain.length >= 8) return 'Using plain ADMIN_PASSWORD (no valid ADMIN_PASSWORD_HASH set).';
  if (hash) return 'ADMIN_PASSWORD_HASH is not in scrypt:salt:key format. Paste the full line printed by `npm run admin:password`, or set ADMIN_PASSWORD instead.';
  return 'Set ADMIN_PASSWORD_HASH (from `npm run admin:password`) or ADMIN_PASSWORD.';
}
