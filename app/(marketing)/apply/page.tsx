import { applicationByMember, currentMember } from '@/lib/members';
import { isLmsOpen } from '@/lib/site-settings';
import { price, terms } from '@/lib/offer';
import { pageMeta } from '@/lib/site';
import type { Applicant } from '../../application-form';
import ApplyPanel from './apply-panel';

export const dynamic = 'force-dynamic';
export const metadata = pageMeta('Apply for membership', 'Three questions, about two minutes. No payment to apply.', '/apply', false);

export default async function ApplyPage({ searchParams }: { searchParams: Promise<{ path?: string | string[] }> }) {
  const { path } = await searchParams;
  let applicant: Applicant | null = null;
  try {
    const member = await currentMember();
    if (member) {
      const [application, lmsOpen] = await Promise.all([applicationByMember(member.id).catch(() => null), isLmsOpen()]);
      applicant = { name: member.full_name, email: member.email, status: member.status, lmsOpen, applied: application ? { pathway: application.pathway, at: Number(application.created_at) } : null };
    }
  } catch (error) { console.error('Applicant lookup failed', error); }
  return (
    <section className="m-section m-apply">
      <div>
        <p className="m-eyebrow">Your application</p>
        <h1>Three questions, <em>about two minutes.</em></h1>
        <p className="m-lead">Tell us who you are, how you want to join and what you want to build.</p>
        <dl className="m-apply-terms"><dt>Annual plan, {price}</dt><dd>{terms.billing} {terms.guarantee}</dd><dt>Scholarship</dt><dd>{terms.scholarship}</dd></dl>
      </div>
      <ApplyPanel initial={path === 'annual' ? 'paid' : 'scholarship'} applicant={applicant} />
    </section>
  );
}
