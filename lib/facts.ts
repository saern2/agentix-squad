/**
 * Facts and proof that only the owner can supply. Nothing here may be guessed.
 *
 * - A fact with `value: null` renders as a visible [VERIFY: …] marker in staging.
 * - An empty proof slot renders as [PROOF COMING] in staging and is hidden in production.
 * - While launchBlockers() returns anything, a production build stops (next.config.ts).
 *   Staging builds need SITE_STAGE=staging.
 */
type Fact = { value: string | null; label: string };
const unknown = (label: string): Fact => ({ value: null, label });

export const facts = {
  operatorName: { value: 'Samiullah', label: 'operator legal name' },
  operatorCountry: { value: 'Pakistan', label: 'operator country' },
  postalAddress: unknown('postal address for legal notices and email'),
  supportEmail: { value: 'samiautomates@gmail.com', label: 'support email' },
  reviewTime: { value: '24 to 48 hours', label: 'review time' },
  sessionCadence: unknown('live session day, time and timezone'),
  feedbackTime: unknown('how soon project feedback arrives'),
  showcaseCadence: unknown('how often members demo their work'),
  emailDay: unknown('day the weekly email goes out'),
  hoursPerWeek: unknown('hours per week a member should plan for'),
  curriculum: unknown('modules and tools for each phase'),
  taxes: unknown('whether taxes and fees are included or added at checkout'),
  renewalReminder: unknown('days before renewal the reminder is sent'),
  processor: unknown('payment processor'),
  scholarshipCoverage: { value: 'the full price of membership', label: 'scholarship coverage' },
  retention: unknown('how long rejected applications and inactive accounts are kept'),
  governingLaw: { value: 'These terms are governed by the laws of Pakistan.', label: 'governing law and jurisdiction' },
} satisfies Record<string, Fact>;
export type FactId = keyof typeof facts;

/**
 * Owner's decision, 26 December 2026: go live without these. Pages leave the sentence out.
 * Give the fact a value above and it appears again; `taxes`, `renewalReminder` and
 * `processor` are needed before any payment is taken (paymentsOpen).
 */
export const liveWithout: string[] = ['postalAddress', 'sessionCadence', 'feedbackTime', 'showcaseCadence', 'emailDay', 'hoursPerWeek', 'curriculum', 'retention'];
const beforePayments = ['taxes', 'renewalReminder', 'processor'];
/** False: prices and terms are listed and applications are read, but nobody is charged. */
export const paymentsOpen: boolean = false;
export const isKnown = (id: FactId) => facts[id].value !== null;

/* ---------------------------------------------------------------- proof slots */
/** `consentOnFile` is typed as `true`: an entry without written permission does not compile. */
export type Project = { name: string; line: string; builder: string; role: string; date: string; url: string; image: string; imageAlt: string; consentOnFile: true };
export type Testimonial = { quote: string; name: string; role: string; date: string; helpedWith: string; disclosure: string; consentOnFile: true };
export type Mentor = { name: string; teaches: string; bio: string; proofUrl: string; photo: string; consentOnFile: true };

export const proof = {
  /** e.g. { count: 0, asOf: '…', source: '…' } */
  members: null as { count: number; asOf: string; source: string } | null,
  projects: [] as Project[],
  mentors: [] as Mentor[],
  testimonials: [] as Testimonial[],
};
export type ProofId = keyof typeof proof;
export const proofLabels: Record<ProofId, string> = {
  members: 'Member count, with the date it was counted',
  projects: 'Member projects: screenshot, name, builder, date, live link',
  mentors: 'Experts: name, photo, checkable background, what they review',
  testimonials: 'Testimonials: name, date, what helped, permission on file',
};
/** Set to true to launch without a slot on purpose. The section then simply does not appear. */
export const launchWithout: Record<ProofId, boolean> = { members: true, projects: true, mentors: true, testimonials: true };

export const hasProof = (id: ProofId) => { const p = proof[id]; return Array.isArray(p) ? p.length > 0 : p !== null; };

/* ------------------------------------------------- work the published copy depends on */
/** `hidden`: not finished, and the site is live without it by the owner's decision. */
export const buildItems = {
  weeklyEmail: { done: false, label: 'Weekly email: someone to write it, a way to send it with one-click unsubscribe, and a postal address (the sign-up form is built)', hidden: true },
  application: { done: true, label: 'Application without a password, confirmation and decision emails', hidden: false },
  checkout: { done: false, label: 'Phase 4: hosted checkout, renewal reminder and self-serve cancellation (the terms promise them)', hidden: !paymentsOpen },
  legalReview: { done: false, label: 'Terms, privacy, refund and scholarship wording reviewed by counsel', hidden: true },
};

export function launchBlockers(): string[] {
  return [
    ...Object.entries(facts as Record<string, Fact>).filter(([id, f]) => !f.value && !liveWithout.includes(id) && (paymentsOpen || !beforePayments.includes(id))).map(([, f]) => `[VERIFY] ${f.label}`),
    ...(Object.keys(proof) as ProofId[]).filter((id) => !hasProof(id) && !launchWithout[id]).map((id) => `[PROOF COMING] ${proofLabels[id]}`),
    ...Object.values(buildItems).filter((b) => !b.done && !b.hidden).map((b) => `[BUILD] ${b.label}`),
  ];
}
