import { database } from './database';

/**
 * Key/value site switches, stored in `app_settings`.
 * `lms_open`: "1" once the administrator opens the member area. Until then every
 * member (approved or not) sees the waitlist screen and no course can be opened.
 */
export async function getSetting(key: string): Promise<string | null> {
  try {
    const row = await database().prepare('SELECT v FROM app_settings WHERE k=?').bind(key).first<{ v: string }>();
    return row?.v ?? null;
  } catch { return null; }
}
export async function setSetting(key: string, value: string) {
  await database().prepare('INSERT INTO app_settings (k,v,updated_at) VALUES (?,?,?) ON DUPLICATE KEY UPDATE v=VALUES(v), updated_at=VALUES(updated_at)').bind(key, value, Date.now()).run();
}
export async function isLmsOpen() { return (await getSetting('lms_open')) === '1'; }
