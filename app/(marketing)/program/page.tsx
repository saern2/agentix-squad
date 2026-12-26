import { Apply, Fact, Head, PageHead } from '../_components/bits';
import { Mentors, Phases, Week } from '../_components/sections';
import { hasProof } from '@/lib/facts';
import { pageMeta, staging } from '@/lib/site';

export const metadata = pageMeta('The program: phases, projects and weekly rhythm', 'Three phases, each ending in a finished project, plus the weekly sessions, feedback and community that keep you building.', '/program');

export default function Program() {
  return <>
    <PageHead name="Program" path="/program" title="Learn it, use it," em="show it.">Three phases, each with a project at the end. You start at the phase that matches your level, not always at the first.</PageHead>
    <section className="m-section">
      <Head eyebrow="The route" title="Three phases," em="three finished things." />
      <Phases />
      <p className="m-after">Modules and tools: <Fact id="curriculum" /></p>
    </section>
    <section className="m-section"><Head eyebrow="The rhythm" title="What a week" em="looks like.">Plan for <Fact id="hoursPerWeek" />.</Head><Week /></section>
    <section className="m-section">
      <Head eyebrow="The library" title="Courses open" em="from your member area.">The library holds material we created, own or are licensed to share. Each course you have access to opens from your member page.</Head>
    </section>
    {(staging || hasProof('mentors')) && <section className="m-section"><Head eyebrow="Experts" title="Who reviews" em="your work." /><Mentors /></section>}
    <section className="m-section m-final"><h2>Start from <em>where you are.</em></h2><p className="m-lead">Tell us your level and what you want to build.</p><Apply /></section>
  </>;
}
