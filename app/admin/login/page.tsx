import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/data';
import { authConfigured } from '@/lib/admin-session';
import { MemberShell, Notice } from '../../member-shell';
import LoginForm from './login-form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin sign in | Agentix Squad', robots: { index: false, follow: false } };

export default async function Login() {
  if (await isAdmin()) redirect('/admin');
  return (
    <MemberShell>
      <div className="auth">
        <div className="auth-side">
          <div className="eyebrow">ADMINISTRATOR</div>
          <h1>Admin <em>sign in.</em></h1>
          <p>Applications, members and courses. Members sign in at <a href="/login">/login</a>.</p>
        </div>
        <div className="auth-card">
          {authConfigured() ? <LoginForm /> : <Notice kind="error">Administrator access has not been configured. Set ADMIN_EMAIL, ADMIN_PASSWORD_HASH and SESSION_SECRET in the hosting environment.</Notice>}
        </div>
      </div>
    </MemberShell>
  );
}
