import { Fact, Known, SupportEmail } from '../_components/bits';
import Legal from '../_components/legal';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Privacy', 'What Agentix Squad collects when you apply or join, who sees it, where it is kept and how to have it deleted.', '/privacy');

/* This page describes what the code does today. Change it in the same commit as any change to data handling. */
export default function Privacy() {
  return (
    <Legal name="Privacy" path="/privacy" title="What we keep," em="and why." intro="Written to match what this site actually does.">
      <h2>When you apply</h2><p>We store your answers: where you are on the mountain, your goal, hours, start date, what you will build, what you can give, the pathway you chose and, for a scholarship, the reason you selected. We also store your name, email, country and timezone, and a link and WhatsApp number if you give them. With them we keep the page you arrived on, the site that sent you and any campaign tag in that link.</p>
      <h2>Why</h2><p>To review your application, reply to you and run your membership. We do not sell this information or use it for advertising.</p>
      <h2>Who sees it</h2><p>The Agentix Squad team. Applications are stored in our database at Hostinger. A copy goes through our n8n automation to a private Google Sheet and to our Gmail inbox so we can review it. Your scholarship reason is not in that copy. Emails to you are sent through Gmail or Resend. Each admin action on an application is logged.</p>
      <h2>If you save and finish later</h2><p>We keep your answers for 30 days so your link works, then delete them. While you fill in the form, your browser also keeps the answers in that tab until you close it.</p>
      <h2>Member accounts</h2><p>An account opens only after approval. Your password is stored as a one-way hash, so we cannot read it. Courses open in Google Drive, where Google’s own privacy policy applies.</p>
      <h2>Weekly email</h2><p>If you sign up, we store your email and the goal and level you choose. Nothing is sent until you confirm. An address that is never confirmed is deleted after 30 days, and every weekly email has a link to stop.</p>
      <h2>Cookies and counting</h2><p>One cookie keeps members signed in for up to 30 days. There are no advertising or analytics cookies. We count how often each step of the application is used, as daily totals that hold no name, address or identifier.</p>
      <h2>Security records</h2><p>We count sign-in attempts and form submissions for each email address to stop abuse, using a scrambled form of the address. These counts are deleted after about a day. We record which emails we sent, to whom and when, for one year.</p>
      <h2>How long</h2><p>We keep applications and accounts for as long as we need them to review applications and run the community.<Known id="retention"> <Fact id="retention" /></Known> You can ask us to delete yours at any time.</p>
      <h2>Your choices</h2><p>Email <SupportEmail /> to see, correct or delete your information.</p>
      <h2>Responsible for this site</h2><p><Fact id="operatorName" />, <Fact id="operatorCountry" />.</p>
    </Legal>
  );
}
