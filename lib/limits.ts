import { createHash } from 'node:crypto';
import { allowLoginAttempt } from './database';

/**
 * Limits for public forms, per email address and for the whole site, in 15-minute windows.
 * Not per IP address: behind the hosting proxy that value can be forged.
 */
const key = (name: string, email: string) => `${name}:${createHash('sha256').update(email).digest('hex').slice(0, 40)}`;
export async function allowForm(name: 'apply' | 'mail', email: string) {
  const now = Date.now(), [perEmail, total] = name === 'apply' ? [5, 120] : [3, 60];
  if (!await allowLoginAttempt(now, key(name, email), perEmail)) return false;
  if (await allowLoginAttempt(now, `${name}:all`, total)) return true;
  console.error(`Site-wide "${name}" limit reached.`);
  return false;
}
export const tooMany = () => Response.json({ error: 'Too many requests just now. Your answers are still here. Try again in 15 minutes.' }, { status: 429, headers: { 'Retry-After': '900' } });
