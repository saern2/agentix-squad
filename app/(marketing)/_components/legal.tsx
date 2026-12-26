import { PageHead } from './bits';
import { claimsUpdated } from '@/lib/site';

export default function Legal({ name, path, title, em, intro, children }: { name: string; path: string; title: string; em: string; intro: string; children: React.ReactNode }) {
  return <>
    <PageHead name={name} path={path} title={title} em={em}>{intro} Last updated {claimsUpdated}.</PageHead>
    <section className="m-section m-legal">
      {children}
    </section>
  </>;
}
