import { PageHead } from './bits';
import { buildItems } from '@/lib/facts';
import { claimsUpdated } from '@/lib/site';

export default function Legal({ name, path, title, em, intro, children }: { name: string; path: string; title: string; em: string; intro: string; children: React.ReactNode }) {
  return <>
    <PageHead name={name} path={path} title={title} em={em}>{intro} Last updated {claimsUpdated}.</PageHead>
    <section className="m-section m-legal">
      {!buildItems.legalReview.done && <p className="m-slot"><strong>[DRAFT]</strong> Not yet reviewed by counsel. This page cannot go live as it is.</p>}
      {children}
    </section>
  </>;
}
