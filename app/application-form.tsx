'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Lock, Sparkles, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { accountSchema, answersSchema, levels, pathways, pathwayLabel, STORY_MIN, STORY_MAX, type Pathway } from '@/lib/application';

/** What the server knows about the visitor: signed in or not, and whether they already applied. */
export type Applicant = { name: string; email: string; status: 'pending' | 'approved' | 'blocked'; lmsOpen: boolean; applied: { pathway: string; at: number } | null };

type Account = { fullName: string; email: string; phone: string; country: string; password: string; website: string };
type Answers = { experience: string; story: string };
const emptyAccount: Account = { fullName: '', email: '', phone: '', country: '', password: '', website: '' };

const questions = [
  { kicker: 'Question 1', title: <>First, <em>who are you?</em></>, lead: 'This creates your member account, so your courses are ready the moment you are approved.' },
  { kicker: 'Question 2', title: <>How would you <em>like to join?</em></>, lead: 'Pick a path and tell us where you are starting from.' },
  { kicker: 'Question 3', title: <>Why Agentix Squad, and <em>what will you build?</em></>, lead: 'Plain words are perfect. This is the part we read most carefully.' },
];

async function post<T>(url: string, body: unknown): Promise<T & { error?: string }> {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again.');
  return j;
}

export default function ApplicationForm({ pathway, onPathwayChange, applicant }: { pathway: Pathway; onPathwayChange: (value: Pathway) => void; applicant: Applicant | null }) {
  const [account, setAccount] = useState<Account>(emptyAccount);
  const [answers, setAnswers] = useState<Answers>({ experience: '', story: '' });
  const [signedIn, setSignedIn] = useState<{ name: string; email: string } | null>(applicant ? { name: applicant.name, email: applicant.email } : null);
  const [step, setStep] = useState(applicant ? 1 : 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ name: string; email: string } | null>(null);
  const submissionId = useRef('');
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  const setA = (key: keyof Account, value: string) => { setAccount((d) => ({ ...d, [key]: value })); setError(''); };
  const setQ = (key: keyof Answers, value: string) => { setAnswers((d) => ({ ...d, [key]: value })); setError(''); };

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const card = heading.current?.closest('form');
    card?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const field = card?.querySelector<HTMLElement>('.apply-step input:not([tabindex="-1"]), .apply-step textarea, .apply-step [role="radio"]');
    (field ?? heading.current)?.focus({ preventScroll: true });
  }, [step]);

  /** Question 1 → create the account (or sign in to an existing one), then continue. */
  async function submitAccount() {
    if (account.website) { setDone({ name: account.fullName, email: account.email }); return; } // honeypot
    const parsed = accountSchema.safeParse(account);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message || 'Please check your details.'); return; }
    setBusy(true); setError('');
    try {
      const r = await post<{ member: { full_name: string; email: string } }>('/api/members/signup', parsed.data);
      setSignedIn({ name: r.member.full_name, email: r.member.email });
      setStep(1);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not create your account.'); }
    finally { setBusy(false); }
  }

  /** Question 3 → send the answers. Identity comes from the account created in question 1. */
  async function submitAnswers() {
    if (!submissionId.current) submissionId.current = crypto.randomUUID();
    const parsed = answersSchema.safeParse({ ...answers, pathway, submissionId: submissionId.current });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(issue?.message || 'Please check your answers.');
      if (String(issue?.path[0]) === 'experience') setStep(1);
      return;
    }
    setBusy(true); setError('');
    try {
      await post('/api/applications', parsed.data);
      setDone(signedIn);
    } catch (e) { setError(e instanceof Error ? e.message : 'We could not send your application just now. Your answers are still here, please try again.'); }
    finally { setBusy(false); }
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step === 0) { submitAccount(); return; }
    if (step === 1) { if (!answers.experience) { setError('Choose where you are starting from.'); return; } setError(''); setStep(2); return; }
    submitAnswers();
  }

  function onKey(e: React.KeyboardEvent<HTMLFormElement>) {
    const target = e.target as HTMLElement;
    if (e.key === 'Enter' && target.tagName === 'INPUT' && step < 2) { e.preventDefault(); e.currentTarget.requestSubmit(); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && target.tagName === 'TEXTAREA') { e.preventDefault(); e.currentTarget.requestSubmit(); }
  }

  /* ---- already applied: nothing more to fill in ---- */
  if (applicant?.applied && !done) {
    const when = new Date(applicant.applied.at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
    return (
      <div className="apply apply-done" role="status">
        <UserCheck size={44} className="text-primary" />
        <h3>You are on the waitlist, {applicant.name.split(/\s+/)[0]}. <em>We are on it.</em></h3>
        <p>Your {pathwayLabel(applicant.applied.pathway).toLowerCase()} application from {when} is with the team. We reply to <strong>{applicant.email}</strong>{applicant.lmsOpen ? '' : ' and email everyone when the member area opens'}.</p>
        <div className="application-actions">
          <Button asChild className="primary-button"><a href="/learn">{applicant.lmsOpen && applicant.status === 'approved' ? 'Open my courses' : 'Check my account'} <ArrowRight size={17} /></a></Button>
        </div>
      </div>
    );
  }

  if (done) {
    const firstName = done.name.trim().split(/\s+/)[0] || 'there';
    return (
      <div className="apply apply-done" role="status">
        <CheckCircle2 size={44} className="text-primary" />
        <h3>Thanks, {firstName}. <em>You are on the waitlist.</em></h3>
        <p>We read every application personally and reply to <strong>{done.email}</strong> within a few days.</p>
        <p>Your member account is ready. When the member area opens and your place is confirmed, your courses appear there.</p>
        <div className="application-actions">
          <Button asChild className="primary-button"><a href="/learn">Go to my account <ArrowRight size={17} /></a></Button>
          <a className="text-link" href="#main">Back to top</a>
        </div>
      </div>
    );
  }

  const q = questions[step];
  const storyLength = answers.story.trim().length;

  return (
    <form onSubmit={submit} onKeyDown={onKey} className="apply" noValidate>
      <div className="apply-progress" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className={i < step ? 'is-done' : i === step ? 'is-active' : ''} />)}</div>
      <div className="apply-meta"><span>{q.kicker} of 3</span><span><Sparkles size={13} /> About two minutes</span></div>

      <div className="apply-step" key={step}>
        <h3 ref={heading} tabIndex={-1} className="apply-question">{q.title}</h3>
        <p className="apply-lead">{q.lead}</p>

        {step === 0 && (
          <div className="apply-grid">
            <label>Full name<Input value={account.fullName} onChange={(e) => setA('fullName', e.target.value)} autoComplete="name" maxLength={120} placeholder="Your name" /></label>
            <label>Email<Input type="email" value={account.email} onChange={(e) => setA('email', e.target.value)} autoComplete="email" maxLength={254} placeholder="you@example.com" /></label>
            <label>Phone or WhatsApp<Input type="tel" value={account.phone} onChange={(e) => setA('phone', e.target.value)} autoComplete="tel" maxLength={25} placeholder="+92 300 1234567" /></label>
            <label>Country<Input value={account.country} onChange={(e) => setA('country', e.target.value)} autoComplete="country-name" maxLength={100} placeholder="Where you live" /></label>
            <label className="apply-wide">Choose a password<Input type="password" value={account.password} onChange={(e) => setA('password', e.target.value)} autoComplete="new-password" maxLength={256} placeholder="At least 8 characters, for your member area" /></label>
            <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={account.website} onChange={(e) => setA('website', e.target.value)} /></label>
            <p className="apply-note apply-wide">Already have an account? Use the same email and password and we sign you in.</p>
          </div>
        )}

        {step === 1 && (
          <>
            {signedIn && <p className="apply-note"><UserCheck size={14} /> Applying as {signedIn.name} · {signedIn.email}</p>}
            <div className="apply-options" role="radiogroup" aria-label="Choose a path">
              {pathways.map((p) => (
                <button type="button" key={p.value} role="radio" aria-checked={pathway === p.value} className={pathway === p.value ? 'apply-option is-selected' : 'apply-option'} onClick={() => onPathwayChange(p.value)}>
                  <span className="apply-option-check"><Check size={14} /></span>
                  <strong>{p.title}</strong>
                  <span className="apply-option-price">{p.price}</span>
                  <span className="apply-option-text">{p.text}</span>
                </button>
              ))}
            </div>
            <p className="apply-sublabel" id="experience-label">Where are you starting from?</p>
            <div className="apply-chips" role="radiogroup" aria-labelledby="experience-label">
              {levels.map((l) => <button type="button" key={l} role="radio" aria-checked={answers.experience === l} className={answers.experience === l ? 'is-selected' : ''} onClick={() => setQ('experience', l)}>{l}</button>)}
            </div>
          </>
        )}

        {step === 2 && (
          <label className="apply-story">
            <span className="sr-only">Your answer</span>
            <Textarea value={answers.story} onChange={(e) => setQ('story', e.target.value)} rows={7} maxLength={STORY_MAX}
              placeholder={pathway === 'scholarship'
                ? 'What do you want to learn, what would you like to build in the next few months, and why would a scholarship make the difference for you?'
                : 'What do you want to learn, and what would you like to have built in the next few months?'} />
            <span className={storyLength >= STORY_MIN ? 'apply-count is-ok' : 'apply-count'}>
              {storyLength >= STORY_MIN ? <><Check size={13} /> Good to go</> : `${STORY_MIN - storyLength} more characters`}
            </span>
          </label>
        )}
      </div>

      {error && <p role="alert" className="form-status">{error}</p>}

      <div className="application-actions">
        {step > (signedIn ? 1 : 0) && <Button type="button" variant="ghost" disabled={busy} onClick={() => { setError(''); setStep(step - 1); }}><ArrowLeft size={16} /> Back</Button>}
        <Button type="submit" className="primary-button" disabled={busy}>
          {busy ? (step === 0 ? 'Creating your account…' : 'Sending…') : step === 0 ? 'Create account and continue' : step === 2 ? 'Send my application' : 'Continue'}{!busy && <ArrowRight size={17} />}
        </Button>
        <span className="apply-private"><Lock size={13} /> Private. Read only by the Agentix team.</span>
      </div>
    </form>
  );
}
