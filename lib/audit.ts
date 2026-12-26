import { database } from './database';

/** Who did what in the admin panel. There is one administrator account, so the actor is always that account. */
export async function audit(action: string, target = '', detail = '') {
  try { await database().prepare('INSERT INTO audit_log (at,action,target,detail) VALUES (?,?,?,?)').bind(Date.now(), action, target.slice(0, 64), detail.slice(0, 300)).run(); }
  catch (error) { console.error('Audit entry could not be saved:', action, error instanceof Error ? error.message : ''); }
}
