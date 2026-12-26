import { Apply, Fact, Head, PageHead } from '../_components/bits';
import { Story } from '../_components/sections';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('About: why Agentix Squad exists', 'The story behind Agentix Squad, who runs it and how to reach a person.', '/about');

export default function About() {
  return <>
    <PageHead name="About" path="/about" title="Time for time." em="That is the trade.">People who know the way shorten the climb for people who do not. Everyone gives something back.</PageHead>
    <section className="m-section" id="story"><Head eyebrow="Founding story" title="A year the first time." em="A day the second." /><Story /></section>
    <section className="m-section">
      <Head eyebrow="Who runs it" title="A person," em="with a name." />
      <dl className="m-week">
        <div><dt>Founder</dt><dd><Fact id="founderName" /></dd></div>
        <div><dt>Operator</dt><dd><Fact id="operatorName" />, <Fact id="operatorCountry" /></dd></div>
        <div><dt>Contact</dt><dd><Fact id="supportEmail" /></dd></div>
        <div><dt>Community</dt><dd>It began as a WhatsApp community, which is still where members talk day to day.</dd></div>
      </dl>
    </section>
    <section className="m-section m-final"><h2>Come and <em>climb with us.</em></h2><Apply /></section>
  </>;
}
