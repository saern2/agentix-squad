import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/data';
import { authConfigured } from '@/lib/admin-session';
import LoginForm from './login-form';
export const dynamic='force-dynamic';
export default async function Login(){
  if(await isAdmin())redirect('/admin');
  return <main className="admin-shell" style={{maxWidth:520}}><a className="text-link" href="/">← Agentix Squad</a><h1 style={{fontSize:'2.5rem',marginTop:36}}>Administrator sign in</h1>{authConfigured()?<LoginForm/>:<p>Administrator access has not been configured. Set the administrator credentials in your hosting environment.</p>}</main>;
}
