import { Apply, Fact, Final, Head, PageHead } from '../_components/bits';
import { FaqList } from '../_components/sections';
import { faqs } from '../_components/content';
import { terms } from '@/lib/offer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Scholarship: join by contributing', 'The same program and community, for people who bring effort, builds and feedback. How approval works, what it covers and the terms.', '/scholarship');

export default function Scholarship() {
  return <>
    <PageHead name="Scholarship" path="/scholarship" title="Pay your way" em="in contribution.">{terms.scholarship}</PageHead>
    <section className="m-section">
      <Head title="We look at how serious you are." />
      <div className="m-fit">
        <div><h3>What counts</h3><ul><li>You know what you want to learn or build, and why.</li><li>You can give it regular hours.</li><li>You will take part: feedback, questions, helping others.</li></ul></div>
        <div><h3>What does not</h3><ul><li>Degrees or job titles.</li><li>Polished English.</li><li>How many people follow you.</li><li>Proof of income. We never ask for bank statements or ID.</li></ul></div>
      </div>
      <p className="m-after">There is no quota to compete for. If the fit and commitment are there, we approve.</p>
    </section>
    <section className="m-section" id="terms">
      <Head title="The scholarship, in plain terms" />
      <dl className="m-week">
        <div><dt>Coverage</dt><dd>It covers <Fact id="scholarshipCoverage" />.</dd></div>
        <div><dt>Length</dt><dd>{terms.scholarshipLength}</dd></div>
        <div><dt>Decision</dt><dd>By email, within <Fact id="reviewTime" />, from a person.</dd></div>
        <div><dt>Expected of you</dt><dd>What we expect of every member: take part, give feedback, finish things.</dd></div>
        <div><dt>Never asked</dt><dd>{terms.scholarshipPromise}</dd></div>
        <div><dt>Not approved</dt><dd>We tell you by email, and you are welcome to apply again.</dd></div>
      </dl>
    </section>
    <section className="m-section m-split"><Head title="Questions people ask first" /><FaqList items={faqs.filter((f) => ['scholarship', 'time', 'level', 'decision', 'after'].includes(f.id))} /></section>
    <Final title="Tell us what you bring."><Apply path="scholarship">Apply for a scholarship</Apply></Final>
  </>;
}
