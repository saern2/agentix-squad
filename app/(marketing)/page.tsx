import Link from 'next/link';
import { getSettings } from '@/lib/data';
import { price } from '@/lib/offer';
import { buildItems, hasProof } from '@/lib/facts';
import { pageMeta, showProjects, siteUrl, staging } from '@/lib/site';
import { Apply, Fact, Final, Head, JsonLd } from './_components/bits';
import { faqs } from './_components/content';
import WeeklyForm from './_components/weekly-form';
import { FaqList, FitLists, MemberStrip, Mentors, Mountain, Phases, Plans, Process, Projects, Review, Story, Testimonials, Week } from './_components/sections';

/** Prerendered, then refreshed at most once a minute or as soon as the admin saves a new headline. */
export const revalidate = 60;
export const metadata = pageMeta('Learn AI with people who already climbed', 'A community for people building with AI, from beginners to experts. Expert guidance shortens the climb, and you give back in effort, builds and feedback.', '/');

export default async function Home() {
  const settings = await getSettings();
  const show = (id: 'members' | 'projects' | 'mentors' | 'testimonials') => staging || hasProof(id);
  return <>
    <JsonLd data={{ '@graph': [{ '@type': 'Organization', '@id': `${siteUrl}/#org`, name: 'Agentix Squad', url: siteUrl, logo: `${siteUrl}/images/agentix-network-logo-256.webp` }, { '@type': 'WebSite', name: 'Agentix Squad', url: siteUrl, inLanguage: 'en', publisher: { '@id': `${siteUrl}/#org` } }] }} />

    <section className="m-hero">
      <div className="m-hero-text">
        <h1>{settings.headline} with people who already climbed.</h1>
        <div>
          <p className="m-lead">Agentix Squad is a community for people learning and building with AI. {settings.description}</p>
          <div className="m-actions">
            <Apply />
            {showProjects ? <Link className="m-link" href="/projects">See member projects</Link> : <Link className="m-link" href="/program">See the program</Link>}
          </div>
          <p className="m-trust">{price}, or a scholarship. A person reads every application. No payment today.</p>
        </div>
      </div>
      <picture>
        <source media="(max-width:860px)" srcSet="/images/scenes/journey-tall.webp" width={1080} height={1210} />
        {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
        <img src="/images/scenes/journey.webp" alt="A tangled thread, labelled not knowing where to start, loosens and becomes the path up a mountain at sunrise. The path begins at Base Camp, passes The Climb, where one person reaches back for the next, and ends at The Peak." width={2000} height={850} fetchPriority="high" />
      </picture>
    </section>

    {show('members') && <div className="m-section m-tight"><MemberStrip /></div>}

    <section className="m-section m-split" id="review">
      <Head title="Show your work. Get an honest review.">You learn AI fastest by making something small and letting people look at it before it is ready. This is what that looks like.</Head>
      <Review />
    </section>

    <section className="m-section m-mist" id="network">
      <Head title="Most of the gap between base and peak is time.">Years of trial, error and not knowing the next step. Someone who has been there can hand you that time back. You pay it on, in effort, builds and feedback. Time for time.</Head>
      <Mountain />
    </section>

    <section className="m-section" id="story">
      <Head title="A year the first time. A day the second." />
      <Story />
    </section>

    <section className="m-section m-mist" id="learning">
      <Head title="Each phase ends with something finished." />
      <Phases />
      <p className="m-after">Modules and tools: <Fact id="curriculum" />. <Link className="m-link" href="/program">See the full program</Link></p>
    </section>

    <section className="m-section m-split" id="week">
      <Head title="What a week looks like">There are courses to work through. What moves you is showing up each week.</Head>
      <Week />
    </section>

    {show('projects') && <section className="m-section" id="projects"><Head title="Built here, by name." /><Projects limit={6} /></section>}
    {show('mentors') && <section className="m-section" id="mentors"><Head title="Who reviews your work." /><Mentors /></section>}

    <section className="m-section m-mist" id="plans">
      <Head title="Pay for the year, or earn your place.">Both lead to the same program and the same community.</Head>
      <Plans />
      <FitLists />
    </section>

    <section className="m-section" id="approach">
      <Head title="A person reads every application." />
      <Process />
      <p className="m-after">If you are not selected this time, we say so by email, and you are welcome to apply again.</p>
    </section>

    {show('testimonials') && <section className="m-section"><Head title="What helped, in their words." /><Testimonials /></section>}

    <section className="m-section m-split m-mist" id="faq">
      <Head title="Questions people ask first" />
      <FaqList items={faqs} />
    </section>

    {(staging || buildItems.weeklyEmail.done) && (
      <section className="m-section m-split" id="not-ready">
        <Head title="Stay close for free.">One email a week: what members built, one useful workflow, and invites to open sessions.</Head>
        <div>
          {!buildItems.weeklyEmail.done && <p className="m-slot"><strong>[HIDDEN]</strong> The sign-up below works. It stays off the live site until someone is ready to write and send the weekly email.</p>}
          <WeeklyForm />
        </div>
      </section>
    )}

    <Final id="apply" title="Tell us where you are on the mountain.">
      <p className="m-lead">Four short steps, about four minutes. A person replies within <Fact id="reviewTime" />.</p>
      <Apply />
    </Final>
  </>;
}
