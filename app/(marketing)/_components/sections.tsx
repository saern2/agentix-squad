import Link from 'next/link';
import { notCharging, terms } from '@/lib/offer';
import { hasProof, proof, paymentsOpen } from '@/lib/facts';
import { Apply, Fact, ProofComing } from './bits';
import { levels, phases, planCards, week, type Faq } from './content';

/* External images are already sized; next/image would add a runtime dependency on the host. */
/* eslint-disable @next/next/no-img-element */

const scene: Record<string, [string, string]> = {
  'Base Camp': ['base-camp', 'At the foot of the mountain, one person takes the end of a tangled thread from another and shows the path.'],
  'The Climb': ['the-climb', 'Halfway up a lantern-lit path, one person reaches back to help the next.'],
  'The Peak': ['the-peak', 'Two people stand by the flag at the top, looking out at the sunrise.'],
};

export function Mountain() {
  return (
    <ol className="m-levels">
      {[...levels].reverse().map((l) => (
        <li key={l.name}>
          <img src={`/images/scenes/${scene[l.name][0]}.webp`} alt={scene[l.name][1]} width={960} height={680} loading="lazy" decoding="async" />
          <h3>{l.name}</h3><p className="m-who">{l.who}</p>
          <dl><div><dt>You give</dt><dd>{l.gives}</dd></div><div><dt>You get</dt><dd>{l.gets}</dd></div></dl>
        </li>
      ))}
    </ol>
  );
}

/** One review, shown rather than described. Works without JavaScript: two radio buttons and CSS. */
export function Review() {
  return (
    <figure className="m-review">
      <fieldset className="m-tabs"><legend className="sr-only">Show the build</legend>
        <label><input type="radio" name="version" value="1" defaultChecked /><span>First try</span></label>
        <label><input type="radio" name="version" value="2" /><span>After feedback</span></label>
      </fieldset>
      <p className="m-build-name">Email sorter for a small shop</p>
      <blockquote className="m-mail-in"><span>A customer writes</span>“Hi, my order was due Tuesday and it still hasn’t arrived. Can you check?”</blockquote>
      <div className="m-v1">
        <h3>Instructions</h3><p>Read this email and tell me what to do.</p>
        <h3>What the AI says</h3><p>The customer seems concerned about an order. You may want to respond promptly and offer assistance.</p>
        <aside><strong>Someone further up says</strong>That answer can’t be used. Give it the four piles you really sort into, and tell it what to do when it isn’t sure.</aside>
      </div>
      <div className="m-v2">
        <h3>Instructions</h3><p>Put this email in one pile: refund, late order, question or other. Quote the words that decided it. If you are not sure, say other.</p>
        <h3>What the AI says</h3><p>Late order. “My order was due Tuesday.”</p>
        <aside><strong>What changed</strong>The shop can act on it, and anyone can check why it chose that pile.</aside>
      </div>
      <figcaption>An example we wrote to show how a review works.</figcaption>
    </figure>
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

/** The same job done twice, a year and then a day, drawn as two paths. */
export function Story() {
  return (
    <div className="m-story">
      <div className="m-story-text">
        <p>We built a site that took a full year to get properly approved in Google Search Console, from 27 December to 27 December. The work was not the hard part. We put it off, and we did not know the next step.</p>
        <p>Later we took on a business site. It was approved within 24 hours, because by then we knew the path.</p>
        <p>Agentix Squad exists to delete that one-year gap for the next person.</p>
      </div>
      <img className="m-years" src="/images/scenes/year-and-day.webp" alt="Two paths. The first site took one year and its path loops over itself. The second took a day and its path is short and straight." width={1100} height={450} loading="lazy" decoding="async" />
    </div>
  );
}

export function Week() {
  return <dl className="m-week">{week.map((w) => <div key={w.what}><dt>{w.what}</dt><dd>{w.detail}</dd>{w.when && <dd className="m-when">{w.when}</dd>}</div>)}</dl>;
}

export function Phases() {
  return <div className="m-route">
      <img src="/images/scenes/three-phases.webp" alt="One thread: first a tangle, then a steady loop, then a finished page on a laptop." width={1500} height={252} loading="lazy" decoding="async" />
      <ol className="m-phases">{phases.map((p, i) => <li key={p.name}><span className="m-phase">Phase {i + 1}</span><h3>{p.name}</h3><p>{p.body}</p><p className="m-build"><strong>You build:</strong> {p.build}</p></li>)}</ol>
    </div>;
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
      <article className="m-dark">
        <h3>Annual plan</h3>
        <p className="m-price">{planCards.annual.price}</p>
        <ul>{planCards.annual.includes.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="m-terms">{terms.billing} {terms.guarantee} {terms.cancellation}</p>
        {!paymentsOpen && <p className="m-terms">{notCharging}</p>}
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
      <li><h3>Join</h3><p>{paymentsOpen ? 'Annual members pay after approval.' : 'Annual members hear from us when payment opens.'} Scholars accept the scholarship terms and their member area opens.</p></li>
    </ol>
  );
}

export function FaqList({ items }: { items: Faq[] }) {
  return <div className="m-faq">{items.map((f) => <details key={f.id} id={f.id}><summary>{f.q}</summary><div>{f.a}</div></details>)}</div>;
}
