import { database } from './database';
import type { EventName } from './events';
export async function count(name: EventName, detail = '') {
  try { await database().prepare('INSERT INTO event_counts (day,name,detail,n) VALUES (?,?,?,1) ON DUPLICATE KEY UPDATE n=n+1').bind(new Date().toISOString().slice(0, 10), name, detail).run(); }
  catch { console.error('Event count could not be saved.'); }
}
