import Network from './network';
import { getSettings } from '@/lib/data';
import { applicationByMember, currentMember } from '@/lib/members';
import type { Applicant } from './application-form';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const settings = await getSettings();
  let applicant: Applicant | null = null;
  try {
    const member = await currentMember();
    if (member) {
      const application = await applicationByMember(member.id).catch(() => null);
      applicant = { name: member.full_name, email: member.email, status: member.status, applied: application ? { pathway: application.pathway, at: Number(application.created_at) } : null };
    }
  } catch (error) { console.error('Applicant lookup failed', error); }
  return <Network settings={settings} applicant={applicant} />;
}
