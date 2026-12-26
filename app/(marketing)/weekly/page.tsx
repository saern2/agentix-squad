import { pageMeta } from '@/lib/site';
import Manage from './manage';

export const metadata = pageMeta('Your weekly email', 'Confirm or stop the weekly Agentix Squad email.', '/weekly', false);
export default function Weekly() { return <section className="m-section m-weekly"><Manage /></section>; }
