import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);
export const SESSION_COOKIE = 'agentix_admin';
export const SESSION_SECONDS = 8 * 60 * 60;
function settings() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH, SESSION_SECRET } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD_HASH || !SESSION_SECRET || SESSION_SECRET.length < 32)
    throw new Error('Administrator authentication is not configured.');
  return { email: ADMIN_EMAIL.trim().toLowerCase(), hash: ADMIN_PASSWORD_HASH, secret: SESSION_SECRET };
}
export function authConfigured() { try { settings(); return true; } catch { return false; } }
export async function verifyPassword(email: string, password: string) {
  const config = settings();
  const [algorithm, salt, key] = config.hash.split(':');
  if (algorithm !== 'scrypt' || !/^[a-f0-9]{32}$/.test(salt || '') || !/^[a-f0-9]{128}$/.test(key || '')) return false;
  const candidate = await derive(password, salt, 64) as Buffer;
  return timingSafeEqual(candidate, Buffer.from(key, 'hex')) && email.trim().toLowerCase() === config.email;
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
