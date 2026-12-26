import { cookies } from 'next/headers';
import { database } from './database';
import { SESSION_COOKIE, validSession } from './admin-session';
export { database };
export const defaults={headline:'Trade time',description:'Expert guidance shortens the climb from beginner to builder. You give back in effort, builds and feedback, and help the next person up.'};
/** Row 4 belongs to this homepage. Row 3 is the previous design's wording, kept so a rollback still reads correctly. */
export async function getSettings(){
  try { const row=await database().prepare('SELECT headline,description FROM settings WHERE id=4').first<typeof defaults>(); return row || defaults; }
  catch { console.error('Homepage settings unavailable; using defaults.'); return defaults; }
}
export async function isAdmin(){return validSession((await cookies()).get(SESSION_COOKIE)?.value);}

/** Host name without port or a leading "www.", so apex and www are the same site. */
function siteName(hostOrUrl: string): string | null {
  try {
    const host = /^[a-z]+:\/\//i.test(hostOrUrl) ? new URL(hostOrUrl).host : hostOrUrl;
    return host.trim().toLowerCase().replace(/:\d+$/, '').replace(/^www\./, '') || null;
  } catch { return null; }
}

/**
 * CSRF guard for state-changing requests. A request passes when the browser
 * says it is same-origin (Sec-Fetch-Site, which scripts cannot forge), or when
 * its Origin matches the site: APP_URL, the host the proxy forwarded, or the
 * host the request arrived on. Requests without an Origin header are refused.
 */
export function sameOrigin(request:Request){
  const origin=request.headers.get('origin');
  if(!origin)return false;
  if(request.headers.get('sec-fetch-site')==='same-origin')return true;
  const requested=siteName(origin);
  if(!requested)return false;
  const candidates=[
    process.env.APP_URL,
    request.headers.get('x-forwarded-host')?.split(',')[0],
    request.headers.get('host'),
    process.env.NODE_ENV==='production' ? undefined : request.url,
  ];
  return candidates.some(c=>c && siteName(c)===requested);
}
