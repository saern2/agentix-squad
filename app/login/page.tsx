import { redirect } from 'next/navigation';
import { MemberShell } from '../member-shell';
import { currentMember } from '@/lib/members';
import { memberAuthConfigured } from '@/lib/member-session';
import LoginForm from './login-form';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  if (await currentMember()) redirect('/learn');
  return (
    <MemberShell>
      <LoginForm configured={memberAuthConfigured()} />
    </MemberShell>
  );
}
