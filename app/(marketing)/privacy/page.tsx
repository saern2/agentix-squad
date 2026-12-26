import { Fact } from '../_components/bits';
import Legal from '../_components/legal';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Privacy', 'What Agentix Squad collects when you apply or join, who sees it, where it is kept and how to have it deleted.', '/privacy');

/* This page describes what the code does today. Change it in the same commit as any change to data handling. */
export default function Privacy() {
  return (
    <Legal name="Privacy" path="/privacy" title="What we keep," em="and why." intro="Written to match what this site actually does.">
      <h2>When you apply or create an account</h2><p>We store your name, email, phone or WhatsApp number, country, chosen pathway, starting level and your written answer. Your password is stored only as a one-way hash, so we cannot read it.</p>
      <h2>Why</h2><p>To review your application, reply to you and run your membership. We do not sell this information or use it for advertising.</p>
      <h2>Who sees it</h2><p>The Agentix Squad team. Applications are stored in our database at Hostinger. A copy goes through our n8n automation to a private Google Sheet and to our Gmail inbox so we can review it.</p>
      <h2>Courses</h2><p>Courses open in Google Drive, where Google’s own privacy policy applies.</p>
      <h2>Cookies</h2><p>One cookie keeps you signed in for up to 30 days. It is needed for the member area. The site sets no advertising or analytics cookies.</p>
      <h2>Security records</h2><p>We count sign-in attempts for each account to stop password guessing. The counter uses a scrambled form of your email.</p>
      <h2>How long</h2><p><Fact id="retention" /></p>
      <h2>Your choices</h2><p>Email <Fact id="supportEmail" /> to see, correct or delete your information.</p>
      <h2>Responsible for this site</h2><p><Fact id="operatorName" />, <Fact id="operatorCountry" />.</p>
    </Legal>
  );
}
