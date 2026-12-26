import { applicationByMember, currentMember } from '@/lib/members';
import { pathwayLabel, statusLabels } from '@/lib/application';
import { emailProvider } from '@/lib/email';
import { buildItems, facts } from '@/lib/facts';
import { sign } from '@/lib/links';
import { price, terms } from '@/lib/offer';
import { pageMeta, staging } from '@/lib/site';
import { Fact } from '../_components/bits';
import ApplyForm from './form';

export const dynamic = 'force-dynamic';
export const metadata = pageMeta('Apply for membership', 'Four short steps, about four minutes. No payment and no account needed to apply.', '/apply', false);

/** Members who are signed in see where their last application stands. */
async function latest() {
  try { const member = await currentMember(); return member && await applicationByMember(member.id); }
  catch { return null; }
}

export default async function ApplyPage({ searchParams }: { searchParams: Promise<{ path?: string | string[] }> }) {
  const { path } = await searchParams, before = await latest();
  return (
    <section className="m-section m-apply">
      <div>
        <p className="m-eyebrow">Your application</p>
        <h1>Four short steps, <em>about four minutes.</em></h1>
        <p className="m-lead">No account and no payment. A person reads it and replies within <Fact id="reviewTime" />.</p>
        {before && <p className="f-notice">You applied on {new Date(Number(before.created_at)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} ({pathwayLabel(before.pathway).toLowerCase()}). Status: {(statusLabels[before.status] ?? before.status).toLowerCase()}. You only need to apply again if something has changed.</p>}
        <dl className="m-apply-terms"><dt>Annual plan, {price}</dt><dd>{terms.billing} {terms.guarantee}</dd><dt>Scholarship</dt><dd>{terms.scholarship}</dd></dl>
      </div>
      {/* eslint-disable-next-line react-hooks/purity -- rendered per request; the time is what is being signed */}
      <ApplyForm initialPath={path === 'annual' ? 'paid' : path === 'scholarship' ? 'scholarship' : ''} started={sign('apply-start', String(Date.now()))}
        weeklyOpen={staging || buildItems.weeklyEmail.done} emailReady={!!emailProvider()} contact={facts.supportEmail.value ?? ''}
        terms={{ paid: `${terms.billing} ${terms.guarantee} ${terms.renewal} ${terms.cancellation}`, scholarship: `${terms.scholarship} ${terms.scholarshipLength} ${terms.scholarshipPromise}` }} />
    </section>
  );
}
