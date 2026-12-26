import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/data';
import { MemberShell } from '../member-shell';
import Admin from './panel';
import { isLmsOpen } from '@/lib/site-settings';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin | Agentix Squad', robots: { index: false, follow: false } };

export default async function Page() {
  if (!await isAdmin()) redirect('/admin/login');
  return (
    <MemberShell signedIn logoutAction="/api/auth/logout" links={[['Member view', '/learn']]}>
      <Admin sheetUrl={process.env.APPLICATIONS_SHEET_URL || ''} webhookConfigured={!!process.env.N8N_WEBHOOK_URL} initialLmsOpen={await isLmsOpen()} />
    </MemberShell>
  );
}
