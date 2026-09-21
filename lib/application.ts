import { z } from 'zod';

/** Three questions, one screen each. Everything admissions needs, nothing more. */
export const pathways = [
  { value: 'paid', title: 'Annual plan', price: '$1,000 / year', text: 'Structured roadmap, live training, project reviews and the community.' },
  { value: 'scholarship', title: 'Scholarship', price: 'Apply for support', text: 'Same program. Tell us why support would make the difference.' },
] as const;
export type Pathway = (typeof pathways)[number]['value'];
export const pathwayLabel = (p: string) => (p === 'paid' ? 'Annual plan' : p === 'scholarship' ? 'Scholarship' : 'Earlier application');

export const levels = ['Just starting', 'Exploring AI tools', 'Using AI regularly', 'Building with AI'] as const;
export type Level = (typeof levels)[number];

export const STORY_MIN = 60;
export const STORY_MAX = 1500;

export const statuses = ['new', 'reviewing', 'shortlisted', 'waitlisted', 'declined', 'scholarship_selected', 'invitation_sent'] as const;
export const statusLabels: Record<string, string> = { new: 'New', reviewing: 'Under review', shortlisted: 'Shortlisted', waitlisted: 'Waitlisted', declined: 'Not selected', scholarship_selected: 'Scholarship selected', invitation_sent: 'Invitation sent' };

const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ()-]{7,24}$/, 'Enter a phone or WhatsApp number with your country code.')
  .refine((v) => { const n = v.replace(/\D/g, '').length; return n >= 7 && n <= 15; }, 'Enter a valid phone number.');

export const applicationSchema = z.object({
  submissionId: z.string().uuid(),
  fullName: z.string().trim().min(2, 'Enter your name.').max(120),
  email: z.string().trim().email('Enter a valid email address.').max(200).transform((s) => s.toLowerCase()),
  phone,
  country: z.string().trim().min(2, 'Enter your country.').max(100),
  pathway: z.enum(['paid', 'scholarship']),
  experience: z.enum(levels, { errorMap: () => ({ message: 'Choose where you are starting from.' }) }),
  story: z
    .string()
    .trim()
    .min(STORY_MIN, `Tell us a little more (at least ${STORY_MIN} characters).`)
    .max(STORY_MAX, `Keep it under ${STORY_MAX} characters.`),
  website: z.string().max(200).optional(), // honeypot: real people leave this empty; the server drops anything else
});
export type Application = z.infer<typeof applicationSchema>;

/** Payload posted to the n8n webhook. Flat keys map 1:1 to Google Sheet columns. */
export function toWebhookPayload(a: Application, source: string) {
  return {
    submissionId: a.submissionId,
    submittedAt: new Date().toISOString(),
    fullName: a.fullName,
    email: a.email,
    phone: a.phone,
    country: a.country,
    pathway: a.pathway === 'paid' ? 'Annual plan ($1,000/year)' : 'Scholarship',
    experience: a.experience,
    story: a.story,
    source,
  };
}
