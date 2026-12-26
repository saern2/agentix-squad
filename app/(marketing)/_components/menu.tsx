'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

/** Navigation links. On small screens they sit behind a button that closes after a choice or on Escape. */
export default function Menu({ links }: { links: [string, string][] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  return (
    <div className="m-menu" onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
      <button type="button" className="m-menu-button" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
      <nav id="site-nav" aria-label="Main" className={open ? 'm-nav is-open' : 'm-nav'}>
        {links.map(([name, href]) => <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} onClick={() => setOpen(false)}>{name}</Link>)}
      </nav>
    </div>
  );
}
