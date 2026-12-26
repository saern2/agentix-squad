import Link from 'next/link';
import { terms } from '@/lib/offer';
import { hasProof, proof } from '@/lib/facts';
import { Apply, Fact, ProofComing } from './bits';
import { levels, phases, planCards, week, type Faq } from './content';

/* External images are already sized; next/image would add a runtime dependency on the host. */
/* eslint-disable @next/next/no-img-element */

export function Mountain() {
  return (
    <ol className="m-levels" aria-label="From the peak down to base camp">
      {levels.map((l) => (
        <li key={l.name}>
          <div><h3>{l.name}</h3><p>{l.who}</p></div>
          <dl><div><dt>Gives</dt><dd>{l.gives}</dd></div><div><dt>Gets</dt><dd>{l.gets}</dd></div></dl>
        </li>
      ))}
    </ol>
  );
}

export function FitLists() {
  return (
    <div className="m-fit">
      <div><h3>This is for you if</h3><ul><li>You are building with AI, or ready to start this month.</li><li>You will show unfinished work and act on feedback.</li><li>You will help the person one step below you.</li></ul></div>
      <div><h3>This is not for you if</h3><ul><li>You want a course library to watch alone.</li><li>You have no hours to give each week.</li><li>You are looking for guaranteed income or a job promise.</li></ul></div>
    </div>
  );
}

/** One year against one day, drawn at true scale: the second bar is 1/365 of the first. */
export function Story() {
  return (
    <div className="m-story">
      <div className="m-scale" role="img" aria-label="Two bars drawn to scale. One year is a full-width bar. Twenty-four hours is a sliver, one 365th of its length.">
        <div><span>First site, alone</span><strong>One year</strong></div><i />
        <div><span>Second site, knowing the way</span><strong>24 hours</strong></div><i className="is-day" />
        <small>Drawn to scale.</small>
      </div>
      <div className="m-story-text">
        <p>“I built a site that took a full year to get properly approved in Google Search Console, from 27 December to 27 December. The work was not the hard part. I procrastinated, and I did not know the next step.</p>
        <p>Later I was assigned a business site. It was approved within 24 hours, because by then I knew the path.</p>
        <p>Agentix Squad exists to delete that one-year gap for the next person.”</p>
        <p className="m-by"><Fact id="founderName" />, founder. <Fact id="storySites" /></p>
      </div>
    </div>
  );
}

export function Week() {
  return <dl className="m-week">{week.map((w) => <div key={w.what}><dt>{w.what}</dt><dd>{w.detail}</dd><dd className="m-when">{w.when}</dd></div>)}</dl>;
}

export function Phases() {
  return <ol className="m-phases">{phases.map((p, i) => <li key={p.name}><span className="m-phase">Phase {i + 1}</span><h3>{p.name}</h3><p>{p.body}</p><p className="m-build"><strong>You build:</strong> {p.build}</p></li>)}</ol>;
}

export function MemberStrip() {
  if (!proof.members) return <ProofComing id="members" />;
  return <p className="m-strip"><strong>{proof.members.count}</strong> members, counted {proof.members.asOf}</p>;
}

export function Projects({ limit }: { limit?: number }) {
  if (!hasProof('projects')) return <ProofComing id="projects" />;
  return (
    <ul className="m-projects">{proof.projects.slice(0, limit).map((p) => (
      <li key={p.url}><img src={p.image} alt={p.imageAlt} width={800} height={500} loading="lazy" /><h3><a href={p.url} rel="noopener">{p.name}</a></h3><p>{p.line}</p><p className="m-by">{p.builder}, {p.role}. {p.date}</p></li>
    ))}</ul>
  );
}

export function Mentors() {
  if (!hasProof('mentors')) return <ProofComing id="mentors" />;
  return (
    <ul className="m-projects">{proof.mentors.map((p) => (
      <li key={p.name}><img src={p.photo} alt={p.name} width={600} height={600} loading="lazy" /><h3><a href={p.proofUrl} rel="noopener">{p.name}</a></h3><p>{p.bio}</p><p className="m-by">Helps with {p.teaches}</p></li>
    ))}</ul>
  );
}

export function Testimonials() {
  if (!hasProof('testimonials')) return <ProofComing id="testimonials" />;
  return (
    <ul className="m-quotes">{proof.testimonials.map((t) => (
      <li key={t.name}><blockquote>{t.quote}</blockquote><p className="m-by">{t.name}, {t.role}. {t.date}. Helped with {t.helpedWith}.{t.disclosure && ` ${t.disclosure}`}</p></li>
    ))}</ul>
  );
}

export function Plans() {
  return (
    <div className="m-plans">
      <article>
        <h3>Annual plan</h3>
        <p className="m-price">{planCards.annual.price}</p>
        <ul>{planCards.annual.includes.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="m-terms">{terms.billing} {terms.guarantee} {terms.cancellation}</p>
        <Apply path="annual">Apply for the annual plan</Apply>
      </article>
      <article>
        <h3>Scholarship</h3>
        <p className="m-price">Paid in contribution</p>
        <ul><li>The same program and community</li><li>You bring weekly effort, builds and feedback</li><li>A person decides, on fit and commitment</li></ul>
        <p className="m-terms">{terms.scholarship} {terms.scholarshipPromise} <Link href="/scholarship">How the scholarship works</Link></p>
        <Apply path="scholarship">Apply for a scholarship</Apply>
      </article>
    </div>
  );
}

export function Process() {
  return (
    <ol className="m-process">
      <li><h3>Apply</h3><p>Four short steps, about four minutes. No account and no payment.</p></li>
      <li><h3>A person reads it</h3><p>You get a reply by email within <Fact id="reviewTime" />.</p></li>
      <li><h3>Join</h3><p>Annual members pay after approval. Scholars accept the scholarship terms. Then your member area opens.</p></li>
    </ol>
  );
}

export function FaqList({ items }: { items: Faq[] }) {
  return <div className="m-faq">{items.map((f) => <details key={f.id} id={f.id}><summary>{f.q}</summary><div>{f.a}</div></details>)}</div>;
}
