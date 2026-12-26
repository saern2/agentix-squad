import Link from 'next/link';
import { fact, staging } from '@/lib/site';
import { facts, hasProof, launchWithout, proofLabels, type FactId, type ProofId } from '@/lib/facts';

/** A confirmed fact, or a clearly marked gap in staging. */
export function Fact({ id }: { id: FactId }) {
  return facts[id].value ? <>{fact(id)}</> : <mark className="m-verify">{fact(id)}</mark>;
}

/** Renders its children only when the fact inside them is known, so a page never shows a gap. */
export function Known({ id, children }: { id: FactId; children: React.ReactNode }) {
  return facts[id].value ? <>{children}</> : null;
}

/** The support address as a link, once confirmed. */
export function SupportEmail() {
  const email = facts.supportEmail.value as string | null;
  return email ? <a className="m-mail" href={`mailto:${email}`}>{email}</a> : <Fact id="supportEmail" />;
}

/** Stands where proof will go. Staging only; production shows nothing. */
export function ProofComing({ id }: { id: ProofId }) {
  if (!staging || hasProof(id) || launchWithout[id]) return null;
  return <p className="m-slot"><strong>[PROOF COMING]</strong> {proofLabels[id]}. Hidden on the live site until real material is added.</p>;
}

export function Head({ title, em = '', children }: { title: string; em?: string; children?: React.ReactNode }) {
  return <div className="m-head"><h2>{title} {em}</h2>{children && <p className="m-lead">{children}</p>}</div>;
}

/** Closing scene shared by every page: the view from the top. */
export function Final({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section className="m-final m-dark" id={id}>
      {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
      <img src="/images/scenes/night.webp" alt="" width={1800} height={765} loading="lazy" decoding="async" />
      <div><h2>{title}</h2>{children}</div>
    </section>
  );
}

export function Apply({ path, children = 'Apply for membership' }: { path?: 'annual' | 'scholarship'; children?: React.ReactNode }) {
  return <Link className="m-button" href={path ? `/apply?path=${path}` : '/apply'}>{children}</Link>;
}

/** Inner-page heading with visible breadcrumb and matching structured data. */
export function PageHead({ name, path, title, em = '', art, children }: { name: string; path: string; title: string; em?: string; art?: 'base-camp' | 'the-climb' | 'the-peak'; children: React.ReactNode }) {
  return (
    <div className="m-pagehead">
      <JsonLd data={{ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://agentixsquad.com' }, { '@type': 'ListItem', position: 2, name, item: `https://agentixsquad.com${path}` }] }} />
      <nav aria-label="Breadcrumb" className="m-crumbs"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">{name}</span></nav>
      <div className="m-pagehead-in">
        <div><h1>{title} {em}</h1><p className="m-lead">{children}</p></div>
        {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
        {art && <img src={`/images/scenes/${art}.webp`} alt="" width={960} height={680} decoding="async" />}
      </div>
    </div>
  );
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c') }} />;
}
