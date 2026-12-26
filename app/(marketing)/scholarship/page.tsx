import { Apply, Fact, Head, PageHead } from '../_components/bits';
import { FaqList } from '../_components/sections';
import { faqs } from '../_components/content';
import { terms } from '@/lib/offer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Scholarship: join by contributing', 'The same program and community, for people who bring effort, builds and feedback. How approval works, what it covers and the terms.', '/scholarship');

export default function Scholarship() {
  return <>
    <PageHead name="Scholarship" path="/scholarship" title="Pay your way" em="in contribution.">{terms.scholarship}</PageHead>
    <section className="m-section">
      <Head eyebrow="What we look for" title="Seriousness," em="not credentials." />
      <div className="m-fit">
        <div><h3>What counts</h3><ul><li>You know what you want to learn or build, and why.</li><li>You can give it regular hours.</li><li>You will take part: feedback, questions, helping others.</li></ul></div>
        <div><h3>What does not</h3><ul><li>Degrees or job titles.</li><li>Polished English.</li><li>How many people follow you.</li><li>Proof of income. We never ask for bank statements or ID.</li></ul></div>
      </div>
      <p className="m-after">There is no quota to compete for. If the fit and commitment are there, we approve.</p>
    </section>
    <section className="m-section" id="terms">
      <Head eyebrow="Scholarship terms" title="What you get," em="what you owe." />
      <dl className="m-week">
        <div><dt>Coverage</dt><dd>It covers <Fact id="scholarshipCoverage" />.</dd></div>
        <div><dt>Length</dt><dd>{terms.scholarshipLength}</dd></div>
        <div><dt>Decision</dt><dd>By email, within <Fact id="reviewTime" />, from a person.</dd></div>
        <div><dt>Expected of you</dt><dd>What we expect of every member: take part, give feedback, finish things.</dd></div>
        <div><dt>Never asked</dt><dd>{terms.scholarshipPromise}</dd></div>
        <div><dt>Not approved</dt><dd>We tell you by email, and you are welcome to apply again.</dd></div>
      </dl>
    </section>
    <section className="m-section m-split"><Head eyebrow="Good questions" title="Before" em="you apply." /><FaqList items={faqs.filter((f) => ['scholarship', 'time', 'level', 'decision', 'after'].includes(f.id))} /></section>
    <section className="m-section m-final"><h2>Tell us <em>what you bring.</em></h2><Apply path="scholarship">Apply for a scholarship</Apply></section>
  </>;
}
