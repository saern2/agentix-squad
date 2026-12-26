/**
 * Where this visit started: campaign tags, landing page and referring site. Held in memory
 * only (no cookie, no storage) and sent once, with the application.
 */
let first: Record<string, string> | null = null;
export function captureOrigins() {
  if (first) return;
  first = { landing: location.pathname };
  for (const [k, v] of new URLSearchParams(location.search)) if (/^utm_(source|medium|campaign|content|term)$/.test(k)) first[k] = v.slice(0, 120);
  try { const r = document.referrer && new URL(document.referrer); if (r && r.host !== location.host) first.referrer = r.host; } catch { /* unreadable referrer */ }
}
export const getOrigins = () => first ?? {};
