import { Apply, PageHead } from '../_components/bits';
import { FaqList } from '../_components/sections';
import { faqs } from '../_components/content';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('FAQ: price, time, scholarship and decisions', 'What Agentix Squad costs, when you pay, refunds, weekly time, scholarships and how long a decision takes.', '/faq');

export default function FaqPage() {
  return <>
    <PageHead name="FAQ" path="/faq" title="Questions people ask" em="before applying.">The wording here matches our terms.</PageHead>
    <section className="m-section"><h2 className="sr-only">All questions</h2><FaqList items={faqs} /></section>
    <section className="m-section m-final"><h2>Ready <em>when you are.</em></h2><Apply /></section>
  </>;
}
