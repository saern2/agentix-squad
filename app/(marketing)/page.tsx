import Link from 'next/link';
import { getSettings } from '@/lib/data';
import { price } from '@/lib/offer';
import { buildItems, hasProof } from '@/lib/facts';
import { pageMeta, showProjects, siteUrl, staging } from '@/lib/site';
import Ascent from './_components/ascent';
import { Apply, Fact, Head, JsonLd } from './_components/bits';
import { faqs } from './_components/content';
import WeeklyForm from './_components/weekly-form';
import { FaqList, FitLists, MemberStrip, Mentors, Mountain, Phases, Plans, Process, Projects, Story, Testimonials, Week } from './_components/sections';

/** Prerendered, then refreshed at most once a minute or as soon as the admin saves a new headline. */
export const revalidate = 60;
export const metadata = pageMeta('Learn AI with people who already climbed', 'A community for people building with AI, from beginners to experts. Expert guidance shortens the climb, and you give back in effort, builds and feedback.', '/');

export default async function Home() {
  const settings = await getSettings();
  const show = (id: 'members' | 'projects' | 'mentors' | 'testimonials') => staging || hasProof(id);
  return <>
    <JsonLd data={{ '@graph': [{ '@type': 'Organization', '@id': `${siteUrl}/#org`, name: 'Agentix Squad', url: siteUrl, logo: `${siteUrl}/images/agentix-network-logo-256.webp` }, { '@type': 'WebSite', name: 'Agentix Squad', url: siteUrl, inLanguage: 'en', publisher: { '@id': `${siteUrl}/#org` } }] }} />

    <section className="m-hero">
      <div>
        <p className="m-eyebrow">For people learning and building with AI</p>
        <h1>{settings.headline} <em>with people who already climbed.</em></h1>
        <p className="m-lead">{settings.description}</p>
        <div className="m-actions">
          <Apply />
          {showProjects ? <Link className="m-link" href="/projects">See member projects</Link> : <Link className="m-link" href="/program">See the program</Link>}
        </div>
        <ul className="m-trust"><li>{price}</li><li>Scholarships available</li><li>Reviewed by a person</li><li>No payment today</li></ul>
      </div>
      <Ascent />
    </section>

    {show('members') && <div className="m-section m-tight"><MemberStrip /></div>}

    <section className="m-section" id="network">
      <Head numbered eyebrow="The mountain" title="Most of the gap between base and peak" em="is time.">Years of trial, error and not knowing the next step. Someone who has been there can hand you that time back. You pay it on, in effort, builds and feedback. Time for time.</Head>
      <Mountain />
      <FitLists />
    </section>

    <section className="m-section" id="story">
      <Head numbered eyebrow="Why this exists" title="A year the first time." em="A day the second." />
      <Story />
    </section>

    <section className="m-section" id="week">
      <Head numbered eyebrow="Your week in the Squad" title="Membership is a rhythm," em="not a library.">There are courses to work through. What moves you is showing up each week.</Head>
      <Week />
    </section>

    <section className="m-section" id="learning">
      <Head numbered eyebrow="What you will build" title="Each phase ends" em="with something finished." />
      <Phases />
      <p className="m-after">Modules and tools: <Fact id="curriculum" />. <Link className="m-link" href="/program">See the full program</Link></p>
    </section>

    {show('projects') && <section className="m-section" id="projects"><Head numbered eyebrow="Member projects" title="Built here," em="by name." /><Projects limit={6} /></section>}
    {show('mentors') && <section className="m-section" id="mentors"><Head numbered eyebrow="Experts" title="Who reviews" em="your work." /><Mentors /></section>}

    <section className="m-section" id="plans">
      <Head numbered eyebrow="Two ways in" title="Pay for the year," em="or earn your place.">Both lead to the same program and the same community.</Head>
      <Plans />
    </section>

    <section className="m-section" id="approach">
      <Head numbered eyebrow="How applying works" title="Read by a person," em="answered either way." />
      <Process />
      <p className="m-after">Not selected this time? We say so by email, and you are welcome to apply again.</p>
    </section>

    {show('testimonials') && <section className="m-section"><Head numbered eyebrow="From members" title="What helped," em="in their words." /><Testimonials /></section>}

    <section className="m-section m-split" id="faq">
      <Head numbered eyebrow="Good questions" title="Before" em="you apply." />
      <FaqList items={faqs} />
    </section>

    {(staging || buildItems.weeklyEmail.done) && (
      <section className="m-section" id="not-ready">
        <Head numbered eyebrow="Not ready yet" title="Stay close" em="for free.">One email a week: what members built, one useful workflow, and invites to open sessions.</Head>
        {!buildItems.weeklyEmail.done && <p className="m-slot"><strong>[HIDDEN]</strong> The sign-up below works. It stays off the live site until someone is ready to write and send the weekly email.</p>}
        <WeeklyForm />
      </section>
    )}

    <section className="m-section m-final" id="apply">
      <h2>Tell us where you are <em>on the mountain.</em></h2>
      <p className="m-lead">Four short steps, about four minutes. A person replies within <Fact id="reviewTime" />.</p>
      <Apply />
    </section>
  </>;
}
