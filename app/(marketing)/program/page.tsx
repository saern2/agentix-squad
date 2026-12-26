import { Apply, Fact, Known, Final, Head, PageHead } from '../_components/bits';
import { Mentors, Phases, Week } from '../_components/sections';
import { hasProof } from '@/lib/facts';
import { pageMeta, staging } from '@/lib/site';

export const metadata = pageMeta('The program: phases, projects and weekly rhythm', 'Three phases, each ending in a finished project, plus the weekly sessions, feedback and community that keep you building.', '/program');

export default function Program() {
  return <>
    <PageHead name="Program" path="/program" art="the-climb" title="Learn it, use it," em="show it.">Three phases, each with a project at the end. You start at the phase that matches your level, not always at the first.</PageHead>
    <section className="m-section">
      <Head title="Three phases, three finished things" />
      <Phases />
      <Known id="curriculum"><p className="m-after">Modules and tools: <Fact id="curriculum" /></p></Known>
    </section>
    <section className="m-section"><Head title="What a week looks like">What moves you is showing up each week.<Known id="hoursPerWeek"> Plan for <Fact id="hoursPerWeek" />.</Known></Head><Week /></section>
    <section className="m-section">
      <Head title="Courses open" em="from your member area.">The library holds material we created, own or are licensed to share. Each course you have access to opens from your member page.</Head>
    </section>
    {hasProof('mentors') && <section className="m-section"><Head title="Who reviews" em="your work." /><Mentors /></section>}
    <Final title="Start from where you are."><p className="m-lead">Tell us your level and what you want to build.</p><Apply /></Final>
  </>;
}
