import { ArrowUpRight, LogOut } from 'lucide-react';

/** Shared chrome for /login, /learn and /admin. Server component: sign-out is a plain form post. */
export function MemberShell({ children, links = [], signedIn = false, logoutAction = '/api/members/logout' }: { children: React.ReactNode; links?: [string, string][]; signedIn?: boolean; logoutAction?: string }) {
  return <>
    <a href="#main" className="skip">Skip to content</a>
    <header className="header">
      <a className="brand" href="/" aria-label="Agentix Squad home">
        <span className="brandmark" aria-hidden="true"><img src="/images/agentix-network-logo-128.webp" width={128} height={128} alt="" decoding="async" /></span>
        <span>agentix<span className="brand-sub">SQUAD</span></span>
      </a>
      <nav className="nav member-nav" aria-label="Member navigation">
        <a href="/">Website</a>
        {links.map(([name, href]) => <a key={href} href={href}>{name}</a>)}
      </nav>
      {signedIn
        ? <form action={logoutAction} method="post"><button type="submit" className="nav-cta"><LogOut size={15} /> Sign out</button></form>
        : <a className="nav-cta" href="/login">Sign in <ArrowUpRight size={16} /></a>}
    </header>
    <main id="main" className="member-shell">{children}</main>
    <footer><a className="brand" href="/">agentix<span className="footer-squad">SQUAD</span></a><span>© {new Date().getFullYear()} Agentix Squad.</span></footer>
  </>;
}

export function Notice({ kind = 'info', children }: { kind?: 'info' | 'error' | 'success'; children: React.ReactNode }) {
  return <p role={kind === 'error' ? 'alert' : 'status'} className={`notice notice-${kind}`}>{children}</p>;
}
