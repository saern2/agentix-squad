/**
 * Funnel counts. Each event adds one to a daily total: no cookie, no identifier, no
 * answers, so nothing here can be traced to a person. Shared by browser and server.
 */
export const eventNames = ['cta_click', 'apply_start', 'apply_step_complete', 'apply_step_error', 'apply_submit', 'scholarship_submit', 'waitlist_submit', 'decision_sent'] as const;
export type EventName = (typeof eventNames)[number];
/** Counted by the server when they really happen, never accepted from a browser. */
export const serverOnly: EventName[] = ['apply_submit', 'scholarship_submit', 'waitlist_submit', 'decision_sent'];

export function track(name: EventName, detail = '') {
  try { void fetch('/api/event', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, detail }) }).catch(() => {}); } catch { /* counting must never disturb the visitor */ }
}
