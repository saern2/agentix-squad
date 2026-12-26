import Link from 'next/link';
import Chrome from './(marketing)/_components/chrome';

export const metadata = { title: 'Page not found | Agentix Squad' };

export default function NotFound() {
  return <Chrome><section className="m-section m-final"><h1>This path <em>leads nowhere.</em></h1><p className="m-lead">The page has moved or never existed.</p><p className="m-actions"><Link className="m-button" href="/">Go to the homepage</Link><Link className="m-link" href="/faq">Read the FAQ</Link></p></section></Chrome>;
}
