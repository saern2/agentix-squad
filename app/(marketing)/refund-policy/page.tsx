import { Fact } from '../_components/bits';
import Legal from '../_components/legal';
import { terms } from '@/lib/offer';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Refund policy', 'The money-back guarantee on your first payment, how to ask for a refund, and what happens when you cancel.', '/refund-policy');

export default function Refunds() {
  return (
    <Legal name="Refund policy" path="/refund-policy" title="Refund" em="policy." intro="How to get your money back, and when.">
      <h2>The guarantee</h2><p>{terms.guarantee}</p>
      <h2>How to ask</h2><p>Email <Fact id="supportEmail" /> from the address on your account within that period. You do not need to give a reason.</p>
      <h2>After the guarantee</h2><p>{terms.cancellation}</p>
      <h2>Renewals</h2><p>{terms.renewal}</p>
    </Legal>
  );
}
