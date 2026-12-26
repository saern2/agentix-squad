import Link from 'next/link';
import Menu from './menu';
import Visit from './visit';
import { Fact, SupportEmail } from './bits';
import { claimsUpdated, showProjects, staging } from '@/lib/site';
import '../marketing.css';

function Brand({ small = false }: { small?: boolean }) {
  return (
    <Link className="brand" href="/" aria-label="Agentix Squad home">
      {!small && <span className="brandmark" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
        <img src="/images/agentix-network-logo-128.webp" srcSet="/images/agentix-network-logo-128.webp 128w, /images/agentix-network-logo-256.webp 256w" sizes="60px" width={128} height={128} alt="" decoding="async" />
      </span>}
      <span>agentix<span className="brand-sub">SQUAD</span></span>
    </Link>
  );
}

/** Header, main landmark and footer shared by every public page. */
export default function Chrome({ children }: { children: React.ReactNode }) {
  const nav: [string, string][] = [['Program', '/program'], ...(showProjects ? [['Projects', '/projects'] as [string, string]] : []), ['Scholarship', '/scholarship'], ['FAQ', '/faq'], ['Sign in', '/login']];
  return (
    <div className="m">
      <a href="#main" className="skip">Skip to content</a>
      <Visit />
      {staging && <aside className="m-staging" aria-label="Staging notice">Staging. Marked items are unconfirmed and block launch.</aside>}
      <header className="m-header"><div className="m-header-in"><Brand /><Menu links={nav} /><Link className="m-button m-button-small" href="/apply">Apply</Link></div></header>
      <main id="main" tabIndex={-1}>{children}</main>
      <footer className="m-footer m-dark">
        <div className="m-footer-in">
          <div>
            <Brand small />
            <p>Operated by <Fact id="operatorName" />, <Fact id="operatorCountry" />.</p>
            <p>Contact: <SupportEmail /></p>
          </div>
          <nav aria-label="Site">
            <Link href="/program">Program</Link>{showProjects && <Link href="/projects">Projects</Link>}<Link href="/scholarship">Scholarship</Link><Link href="/faq">FAQ</Link><Link href="/about">About</Link>
          </nav>
          <nav aria-label="Legal">
            <Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/refund-policy">Refund policy</Link><Link href="/scholarship#terms">Scholarship terms</Link><Link href="/login">Member sign in</Link>
          </nav>
        </div>
        <p className="m-footer-base">© {new Date().getFullYear()} Agentix Squad. Claims last updated {claimsUpdated}.</p>
      </footer>
    </div>
  );
}
