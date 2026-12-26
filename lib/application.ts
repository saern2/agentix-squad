import { price } from './offer.ts';

/**
 * The application: its questions, its checks and its labels. The form and the server
 * run the same `check`, so they can never disagree. No dependencies: this ships to the browser.
 */
type Option = { value: string; title: string; text?: string };

export const mountain: Option[] = [
  { value: 'base', title: 'Base Camp', text: 'New to AI, or only tried a few tools.' },
  { value: 'climb', title: 'The Climb', text: 'Building already, and getting stuck in places.' },
  { value: 'peak', title: 'The Peak', text: 'Experienced. I can shorten the way for others.' },
];
export const goals: Option[] = [
  { value: 'learn', title: 'Learn AI from the start' },
  { value: 'work', title: 'Use AI in the work I already do' },
  { value: 'build', title: 'Build and launch a product or project' },
  { value: 'brand', title: 'Build a portfolio or personal brand' },
  { value: 'guide', title: 'Share what I know and review others’ work' },
];
export const hours: Option[] = [
  { value: 'under2', title: 'Under 2 hours' }, { value: '2to4', title: '2 to 4 hours' },
  { value: '5to9', title: '5 to 9 hours' }, { value: '10plus', title: '10 hours or more' },
];
export const starts: Option[] = [
  { value: 'now', title: 'This week' }, { value: 'month', title: 'This month' },
  { value: 'later', title: 'In a few months' }, { value: 'unsure', title: 'Not sure yet' },
];
export const gives: Option[] = [
  { value: 'feedback', title: 'Feedback on other people’s work' },
  { value: 'builds', title: 'My own builds, shown while unfinished' },
  { value: 'teaching', title: 'Teaching or explaining something I know' },
  { value: 'skill', title: 'A skill, such as design, code, writing or sales' },
];
export const pathways: Option[] = [
  { value: 'paid', title: 'Annual plan', text: `${price}, only after approval.` },
  { value: 'scholarship', title: 'Scholarship', text: 'Paid in contribution instead of money.' },
  { value: 'unsure', title: 'Not sure yet', text: 'We read your answers and suggest one.' },
];
export const needs: Option[] = [
  { value: 'student', title: 'I am a student' },
  { value: 'between', title: 'I have no regular income right now' },
  { value: 'local', title: 'The price is high for incomes where I live' },
  { value: 'support', title: 'I support other people' },
  { value: 'private', title: 'I would rather not say' },
];
export const titleOf = (options: Option[], value: string) => options.find((o) => o.value === value)?.title || value;

export type Pathway = 'paid' | 'scholarship' | 'unsure';
export const pathwayLabel = (p: string) => (pathways.find((x) => x.value === p)?.title ?? 'Earlier application');

export const BUILD_MIN = 60;
export const BUILD_MAX = 500;

export type Answers = {
  level: string; goal: string; goalNote: string; hours: string;
  start: string; build: string; gives: string[];
  pathway: string; need: string;
  fullName: string; email: string; country: string; timezone: string; link: string; whatsapp: string;
  conduct: boolean; weekly: boolean;
};
export const emptyAnswers: Answers = {
  level: '', goal: '', goalNote: '', hours: '', start: '', build: '', gives: [], pathway: '', need: '',
  fullName: '', email: '', country: '', timezone: '', link: '', whatsapp: '', conduct: false, weekly: false,
};
export type Field = keyof Answers;
export const steps: { title: string; fields: Field[] }[] = [
  { title: 'Where you are', fields: ['level', 'goal', 'goalNote', 'hours'] },
  { title: 'What you will build', fields: ['start', 'build', 'gives'] },
  { title: 'How you want to join', fields: ['pathway', 'need'] },
  { title: 'How to reach you', fields: ['fullName', 'email', 'country', 'timezone', 'link', 'whatsapp'] },
  { title: 'Check your answers', fields: ['conduct'] },
];

const has = (options: Option[], v: string) => options.some((o) => o.value === v);
export const validEmail = (v: string) => v.length <= 254 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(v);
const validZone = (v: string) => { try { new Intl.DateTimeFormat('en', { timeZone: v }); return true; } catch { return false; } };

/** Turns anything received (a request body, a saved draft) into well-typed, trimmed, length-limited answers. */
export function clean(input: unknown): Answers {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const s = (k: string, max: number) => (typeof o[k] === 'string' ? (o[k] as string).trim().slice(0, max) : '');
  const line = (k: string, max: number) => s(k, max).replace(/\s+/g, ' ');
  return {
    level: s('level', 24), goal: s('goal', 24), goalNote: line('goalNote', 200), hours: s('hours', 24), start: s('start', 24),
    build: s('build', BUILD_MAX + 1), gives: Array.isArray(o.gives) ? gives.map((g) => g.value).filter((g) => (o.gives as unknown[]).includes(g)) : [],
    pathway: s('pathway', 24), need: s('need', 24),
    fullName: line('fullName', 120), email: s('email', 255).toLowerCase(), country: line('country', 100), timezone: s('timezone', 64),
    link: s('link', 300), whatsapp: s('whatsapp', 25), conduct: o.conduct === true, weekly: o.weekly === true,
  };
}

/** Plain-language problems by field. Empty when the answers are ready to send. */
export function check(a: Answers, only?: Field[]): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {};
  if (!has(mountain, a.level)) e.level = 'Choose where you are on the mountain.';
  if (!has(goals, a.goal)) e.goal = 'Choose your main goal.';
  if (!has(hours, a.hours)) e.hours = 'Choose how many hours you can give each week.';
  if (!has(starts, a.start)) e.start = 'Choose when you can start.';
  if (a.build.trim().length < BUILD_MIN) e.build = `Write a little more about what you will have built (at least ${BUILD_MIN} characters).`;
  else if (a.build.trim().length > BUILD_MAX) e.build = `Shorten this to ${BUILD_MAX} characters.`;
  if (!a.gives.length) e.gives = 'Choose at least one thing you can give.';
  if (!has(pathways, a.pathway)) e.pathway = 'Choose how you want to join.';
  if (a.pathway === 'scholarship' && !has(needs, a.need)) e.need = 'Choose the closest reason, or “I would rather not say”.';
  if (a.fullName.trim().length < 2 || /:\/\/|www\./i.test(a.fullName)) e.fullName = 'Enter your name.';
  if (!validEmail(a.email.trim())) e.email = 'Enter an email address like name@example.com.';
  if (a.country.trim().length < 2) e.country = 'Enter the country you live in.';
  if (!a.timezone.trim() || !validZone(a.timezone.trim())) e.timezone = 'Enter a timezone like Asia/Karachi.';
  if (a.link.trim() && !/^https?:\/\/[^\s.]+\.\S+$/i.test(a.link.trim())) e.link = 'Enter a full link starting with https://, or leave this empty.';
  if (a.whatsapp.trim() && !/^\+[0-9 ()-]{7,24}$/.test(a.whatsapp.trim())) e.whatsapp = 'Enter the number with its country code, like +92 300 1234567, or leave this empty.';
  if (!a.conduct) e.conduct = 'Tick this box to agree before you submit.';
  if (only) for (const k of Object.keys(e) as Field[]) if (!only.includes(k)) delete e[k];
  return e;
}

/** Someone with little time or no start date is offered the weekly email. Never a block. */
export const notReady = (a: Answers) => a.hours === 'under2' || a.start === 'later' || a.start === 'unsure';

/** Short reference people can quote. Derived from the id, so it never needs storing. */
export const referenceOf = (id: string) => 'AX-' + id.replace(/-/g, '').slice(0, 8).toUpperCase();

/** Every answer as label and value: check-answers screen, confirmation email and admin panel. */
export function summary(a: Answers): { field: Field; step: number; label: string; value: string }[] {
  const rows: [Field, number, string, string][] = [
    ['level', 0, 'Where you are', titleOf(mountain, a.level)],
    ['goal', 0, 'Main goal', titleOf(goals, a.goal) + (a.goalNote ? `. ${a.goalNote}` : '')],
    ['hours', 0, 'Hours a week', titleOf(hours, a.hours)],
    ['start', 1, 'Can start', titleOf(starts, a.start)],
    ['build', 1, 'Built in 90 days', a.build],
    ['gives', 1, 'What you can give', a.gives.map((g) => titleOf(gives, g)).join('; ')],
    ['pathway', 2, 'Pathway', pathwayLabel(a.pathway)],
    ...(a.pathway === 'scholarship' ? [['need', 2, 'Why a scholarship', titleOf(needs, a.need)] as [Field, number, string, string]] : []),
    ['fullName', 3, 'Name', a.fullName],
    ['email', 3, 'Email', a.email],
    ['country', 3, 'Country', a.country],
    ['timezone', 3, 'Timezone', a.timezone],
    ['link', 3, 'Link to your work', a.link || 'Not given'],
    ['whatsapp', 3, 'WhatsApp', a.whatsapp || 'Not given'],
  ];
  return rows.map(([field, step, label, value]) => ({ field, step, label, value }));
}

/* ---------------------------------------------------------------- review */
export const statuses = ['new', 'reviewing', 'shortlisted', 'waitlisted', 'declined', 'scholarship_selected', 'invitation_sent'] as const;
export const statusLabels: Record<string, string> = { new: 'New', reviewing: 'Under review', shortlisted: 'Shortlisted', accepted: 'Accepted', waitlisted: 'Waitlisted', declined: 'Not selected', scholarship_selected: 'Scholarship selected', invitation_sent: 'Invitation sent' };
/** Statuses a reviewer sets by hand on a new-style application. The rest come from a decision, which emails the applicant. */
export const openStatuses: string[] = ['new', 'reviewing', 'shortlisted'];
export const decisions = ['accept_paid', 'accept_scholarship', 'waitlist', 'decline', 'delay'] as const;
export type Decision = (typeof decisions)[number];
export const REVIEW_HOURS = 48;

/** Payload posted to the n8n webhook. Same ten keys as always: they map 1:1 to Google Sheet columns. */
export function toWebhookPayload(id: string, a: Answers, source: string) {
  return {
    submissionId: id,
    submittedAt: new Date().toISOString(),
    fullName: a.fullName,
    email: a.email,
    phone: a.whatsapp,
    country: a.country,
    pathway: a.pathway === 'paid' ? 'Annual plan ($1,000/year)' /* fixed text: existing Google Sheet rows use it */ : pathwayLabel(a.pathway),
    experience: titleOf(mountain, a.level),
    story: storyOf(a),
    source,
  };
}
/** The answers as one readable text, for the Sheet's Story column and the older admin view. The need band stays out of the Sheet. */
export const storyOf = (a: Answers) => summary(a).filter((r) => ['goal', 'hours', 'start', 'build', 'gives', 'link'].includes(r.field)).map((r) => `${r.label}: ${r.value}`).join('\n');
