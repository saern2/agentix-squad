import { notFound } from 'next/navigation';
import { Apply, PageHead } from '../_components/bits';
import { Projects } from '../_components/sections';
import { pageMeta, showProjects } from '@/lib/site';

export const metadata = pageMeta('Member projects', 'Projects built by Agentix Squad members, each with its builder, date and a live link.', '/projects');

export default function ProjectsPage() {
  if (!showProjects) notFound();
  return <>
    <PageHead name="Projects" path="/projects" title="Built here," em="by name.">Every project lists who made it, when, and where to see it working. Published with the builder’s permission.</PageHead>
    <section className="m-section"><h2 className="sr-only">All projects</h2><Projects /></section>
    <section className="m-section m-final"><h2>Build the <em>next one.</em></h2><Apply /></section>
  </>;
}
