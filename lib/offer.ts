/**
 * The only place the price and trust terms are worded. Every page, the FAQ, the legal
 * pages and the application import these strings; tests/pages.mjs fails if a page
 * states them differently. Change a line here and it changes everywhere.
 */
export const price = '$1,000 USD/year';
export const guaranteeDays = 30;

export const terms = {
  billing: `${price}, billed annually, only after your application is approved. No payment to apply.`,
  guarantee: `${guaranteeDays}-day money-back guarantee on your first payment, once per member: a full refund to your original payment method, and your membership ends.`,
  renewal: 'Your plan renews each year until you cancel. We email you a reminder before charging, and tell you in advance if the price changes.',
  cancellation: `Cancel anytime in the member area. Your access continues to the end of your paid year, with no partial refund outside the ${guaranteeDays}-day guarantee.`,
  scholarship: 'Same program, same community. Approval is based on genuine interest, commitment and what you can contribute.',
  scholarshipLength: 'A scholarship lasts 12 months and renews on participation.',
  scholarshipPromise: 'You are never asked for a testimonial or to recruit anyone, and what you tell us about your situation stays confidential.',
} as const;

/** Shown while `paymentsOpen` in lib/facts.ts is false. */
export const notCharging = 'We are not taking payments yet. If you are approved for the annual plan, we email you when payment opens, with the full terms, and you decide then.';

/** Phase 4: label of the separate, unticked consent box at checkout. */
export const checkoutConsent = `I agree to ${price}, renewing each year until I cancel, under the Terms and Refund Policy linked here.`;
