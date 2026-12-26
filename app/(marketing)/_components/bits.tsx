import Link from 'next/link';
import { fact, staging } from '@/lib/site';
import { facts, hasProof, proofLabels, type FactId, type ProofId } from '@/lib/facts';

/** A confirmed fact, or a clearly marked gap in staging. */
export function Fact({ id }: { id: FactId }) {
  return facts[id].value ? <>{fact(id)}</> : <mark className="m-verify">{fact(id)}</mark>;
}

/** The support address as a link, once confirmed. */
export function SupportEmail() {
  const email = facts.supportEmail.value as string | null;
  return email ? <a className="m-mail" href={`mailto:${email}`}>{email}</a> : <Fact id="supportEmail" />;
}

/** Stands where proof will go. Staging only; production shows nothing. */
export function ProofComing({ id }: { id: ProofId }) {
  if (!staging || hasProof(id)) return null;
  return <p className="m-slot"><strong>[PROOF COMING]</strong> {proofLabels[id]}. Hidden on the live site until real material is added.</p>;
}

export function Head({ eyebrow, title, em, children, numbered = false }: { eyebrow: string; title: string; em: string; children?: React.ReactNode; numbered?: boolean }) {
  return (
    <div className="m-head">
      <p className={numbered ? 'm-eyebrow m-num' : 'm-eyebrow'}>{eyebrow}</p>
      <h2>{title} <em>{em}</em></h2>
      {children && <p className="m-lead">{children}</p>}
    </div>
  );
}

export function Apply({ path, children = 'Apply for membership' }: { path?: 'annual' | 'scholarship'; children?: React.ReactNode }) {
  return <Link className="m-button" href={path ? `/apply?path=${path}` : '/apply'}>{children}</Link>;
}

/** Inner-page heading with visible breadcrumb and matching structured data. */
export function PageHead({ name, path, title, em, children }: { name: string; path: string; title: string; em: string; children: React.ReactNode }) {
  return (
    <div className="m-pagehead">
      <JsonLd data={{ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://agentixsquad.com' }, { '@type': 'ListItem', position: 2, name, item: `https://agentixsquad.com${path}` }] }} />
      <nav aria-label="Breadcrumb" className="m-crumbs"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">{name}</span></nav>
      <h1>{title} <em>{em}</em></h1>
      <p className="m-lead">{children}</p>
    </div>
  );
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c') }} />;
}
