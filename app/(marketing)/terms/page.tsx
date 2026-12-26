import Link from 'next/link';
import { Fact, Known } from '../_components/bits';
import Legal from '../_components/legal';
import { notCharging, terms } from '@/lib/offer';
import { paymentsOpen } from '@/lib/facts';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Terms of membership', 'Price, renewal, cancellation, refunds, conduct and content rules for Agentix Squad members.', '/terms');

export default function Terms() {
  return (
    <Legal name="Terms" path="/terms" title="Terms of" em="membership." intro="The agreement between you and the operator of Agentix Squad.">
      <h2>Who we are</h2><p>Agentix Squad is operated by <Fact id="operatorName" />, <Fact id="operatorCountry" />.<Known id="postalAddress"> Address: <Fact id="postalAddress" />.</Known> Contact: <Fact id="supportEmail" />.</p>
      <h2>Applying</h2><p>Applying is free and does not guarantee a place. A person reviews each application and replies within <Fact id="reviewTime" />.</p>
      <h2>Price</h2><p>{terms.billing}</p>{!paymentsOpen && <p>{notCharging}</p>}<Known id="processor"><p>Taxes and fees: <Fact id="taxes" />. Payment is taken on a checkout page hosted by <Fact id="processor" />; we never receive your card details.</p></Known>
      <h2>Renewal</h2><p>{terms.renewal}</p><Known id="renewalReminder"><p>Reminder: <Fact id="renewalReminder" />.</p></Known>
      <h2>Cancellation</h2><p>{terms.cancellation}</p>
      <h2>Refunds</h2><p>{terms.guarantee} See the <Link href="/refund-policy">refund policy</Link>.</p>
      <h2>Scholarships</h2><p>{terms.scholarship} {terms.scholarshipLength} See the <Link href="/scholarship#terms">scholarship terms</Link>.</p>
      <h2>Conduct</h2><p>Respect people’s time. Be honest about your results and credit your sources. Harassment, spam or sharing another member’s private work ends a membership.</p>
      <h2>Your work and ours</h2><p>What you build is yours. We show it publicly only with your written permission. Course material is for members and may not be copied or resold.</p>
      <h2>No promised outcome</h2><p>We offer guidance and community. We do not promise income, employment or any particular result.</p>
      <h2>Law</h2><p><Fact id="governingLaw" /></p>
    </Legal>
  );
}
