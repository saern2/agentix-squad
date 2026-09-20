import Network from './network';
import { getSettings } from '@/lib/data';
export const dynamic = 'force-dynamic';
export default async function Home(){ return <Network settings={await getSettings()} />; }
