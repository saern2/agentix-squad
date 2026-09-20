import { cookies } from 'next/headers';
import { database } from './database';
import { SESSION_COOKIE, validSession } from './admin-session';
export { database };
export const defaults={headline:'Get to know AI.',description:'Learn the basics, try useful tools, and build projects with people you can ask for help. Explore the $1,000/year plan or apply for scholarship support.'};
export async function getSettings(){
  try { const row=await database().prepare('SELECT headline,description FROM settings WHERE id=3').first<typeof defaults>(); return row || defaults; }
  catch { console.error('Homepage settings unavailable; using defaults.'); return defaults; }
}
export async function isAdmin(){return validSession((await cookies()).get(SESSION_COOKIE)?.value);}
export function sameOrigin(request:Request){
  const origin=request.headers.get('origin');
  if(!origin)return false;
  try {
    // APP_URL is explicit because reverse proxies can change the internal request URL.
    const expected=new URL(process.env.APP_URL || (process.env.NODE_ENV==='production' ? '' : request.url)).origin;
    return origin===expected;
  } catch { return false; }
}
