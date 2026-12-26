import { randomUUID } from 'node:crypto';
import { database } from './database';
import { origin, sign } from './links';
import { sendEmail } from './email';
import { confirmWeekly } from './email-templates';

/** Weekly email: nobody is added until they confirm from their own inbox. */
export async function subscribe(email: string, goal = '', level = '') {
  const db = database();
  await db.prepare("INSERT INTO subscribers (id,email,goal,level,status,created_at) VALUES (?,?,?,?,'pending',?) ON DUPLICATE KEY UPDATE goal=VALUES(goal), level=VALUES(level)").bind(randomUUID(), email, goal, level, Date.now()).run();
  const row = await db.prepare('SELECT id,status FROM subscribers WHERE email=?').bind(email).first<{ id: string; status: string }>();
  if (!row || row.status === 'confirmed') return;
  await sendEmail('weekly_confirm', email, confirmWeekly(`${origin()}/weekly#confirm=${sign('weekly-confirm', row.id)}`));
}
export async function setSubscription(id: string, on: boolean) {
  const r = on
    ? await database().prepare("UPDATE subscribers SET status='confirmed', confirmed_at=COALESCE(confirmed_at,?) WHERE id=?").bind(Date.now(), id).run()
    : await database().prepare("UPDATE subscribers SET status='unsubscribed' WHERE id=?").bind(id).run();
  return r.meta.changes > 0;
}
