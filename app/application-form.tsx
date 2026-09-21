'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { applicationSchema, levels, pathways, STORY_MIN, STORY_MAX, type Pathway } from '@/lib/application';

type Draft = { fullName: string; email: string; phone: string; country: string; experience: string; story: string; website: string };
const empty: Draft = { fullName: '', email: '', phone: '', country: '', experience: '', story: '', website: '' };

const questions = [
  { kicker: 'Question 1', title: <>First, <em>who are you?</em></>, lead: 'So we know who we are talking to and where to reply.' },
  { kicker: 'Question 2', title: <>How would you <em>like to join?</em></>, lead: 'Pick a path and tell us where you are starting from.' },
  { kicker: 'Question 3', title: <>Why Agentix Squad, and <em>what will you build?</em></>, lead: 'Plain words are perfect. This is the part we read most carefully.' },
];
const stepFields: (keyof Draft | 'pathway')[][] = [['fullName', 'email', 'phone', 'country'], ['pathway', 'experience'], ['story']];

export default function ApplicationForm({ pathway, onPathwayChange }: { pathway: Pathway; onPathwayChange: (value: Pathway) => void }) {
  const [data, setData] = useState<Draft>(empty);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const submissionId = useRef('');
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  const set = (key: keyof Draft, value: string) => { setData((d) => ({ ...d, [key]: value })); setError(''); };

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const card = heading.current?.closest('form');
    card?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const field = card?.querySelector<HTMLElement>('.apply-step input:not([tabindex="-1"]), .apply-step textarea, .apply-step [role="radio"]');
    (field ?? heading.current)?.focus({ preventScroll: true });
  }, [step]);

  function validate(upTo: number) {
    if (!submissionId.current) submissionId.current = crypto.randomUUID();
    const parsed = applicationSchema.safeParse({ ...data, pathway, submissionId: submissionId.current });
    if (parsed.success) return { ok: true as const, value: parsed.data };
    const wanted = stepFields.slice(0, upTo + 1).flat();
    const issue = parsed.error.issues.find((i) => wanted.includes(String(i.path[0]) as keyof Draft));
    if (!issue) return { ok: true as const, value: null };
    const at = stepFields.findIndex((f) => f.includes(String(issue.path[0]) as keyof Draft));
    return { ok: false as const, message: issue.message, at: at < 0 ? upTo : at };
  }

  function next() {
    const result = validate(step);
    if (!result.ok) { setError(result.message); setStep(result.at); return; }
    setError('');
    setStep(step + 1);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step < 2) { next(); return; }
    if (data.website) { setDone(true); return; } // honeypot filled: pretend success, send nothing
    const result = validate(2);
    if (!result.ok) { setError(result.message); setStep(result.at); return; }
    if (!result.value) return;
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/applications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(result.value) });
      const json = (await response.json().catch(() => ({}))) as { error?: string; reference?: string };
      if (!response.ok || !json.reference) throw new Error(json.error || 'We could not send your application just now. Your answers are still here, please try again.');
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not send your application just now. Your answers are still here, please try again.');
    } finally { setBusy(false); }
  }

  function onKey(e: React.KeyboardEvent<HTMLFormElement>) {
    const target = e.target as HTMLElement;
    if (e.key === 'Enter' && target.tagName === 'INPUT' && step < 2) { e.preventDefault(); next(); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && target.tagName === 'TEXTAREA') { e.preventDefault(); e.currentTarget.requestSubmit(); }
  }

  if (done) {
    const firstName = data.fullName.trim().split(/\s+/)[0] || 'there';
    return (
      <div className="apply apply-done" role="status">
        <CheckCircle2 size={44} className="text-primary" />
        <h3>Thanks, {firstName}. <em>Your application is in.</em></h3>
        <p>We read every application personally and reply to <strong>{data.email}</strong> within a few days.</p>
        <p>While you wait, you can create your member account. Once we approve it, your courses appear there.</p>
        <div className="application-actions">
          <Button asChild className="primary-button"><a href={`/login?mode=signup&email=${encodeURIComponent(data.email)}&name=${encodeURIComponent(data.fullName)}`}>Create my account <ArrowRight size={17} /></a></Button>
          <a className="text-link" href="#main">Back to top</a>
        </div>
      </div>
    );
  }

  const q = questions[step];
  const storyLength = data.story.trim().length;

  return (
    <form onSubmit={submit} onKeyDown={onKey} className="apply" noValidate>
      <div className="apply-progress" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className={i < step ? 'is-done' : i === step ? 'is-active' : ''} />)}</div>
      <div className="apply-meta"><span>{q.kicker} of 3</span><span><Sparkles size={13} /> About two minutes</span></div>

      <div className="apply-step" key={step}>
        <h3 ref={heading} tabIndex={-1} className="apply-question">{q.title}</h3>
        <p className="apply-lead">{q.lead}</p>

        {step === 0 && (
          <div className="apply-grid">
            <label>Full name<Input value={data.fullName} onChange={(e) => set('fullName', e.target.value)} autoComplete="name" maxLength={120} placeholder="Your name" /></label>
            <label>Email<Input type="email" value={data.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" maxLength={200} placeholder="you@example.com" /></label>
            <label>Phone or WhatsApp<Input type="tel" value={data.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" maxLength={25} placeholder="+92 300 1234567" /></label>
            <label>Country<Input value={data.country} onChange={(e) => set('country', e.target.value)} autoComplete="country-name" maxLength={100} placeholder="Where you live" /></label>
            <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={data.website} onChange={(e) => set('website', e.target.value)} /></label>
          </div>
        )}

        {step === 1 && (
          <>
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
              {levels.map((l) => <button type="button" key={l} role="radio" aria-checked={data.experience === l} className={data.experience === l ? 'is-selected' : ''} onClick={() => set('experience', l)}>{l}</button>)}
            </div>
          </>
        )}

        {step === 2 && (
          <label className="apply-story">
            <span className="sr-only">Your answer</span>
            <Textarea value={data.story} onChange={(e) => set('story', e.target.value)} rows={7} maxLength={STORY_MAX}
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
        {step > 0 && <Button type="button" variant="ghost" disabled={busy} onClick={() => { setError(''); setStep(step - 1); }}><ArrowLeft size={16} /> Back</Button>}
        <Button type="submit" className="primary-button" disabled={busy}>
          {busy ? 'Sending…' : step === 2 ? 'Send my application' : 'Continue'}{!busy && <ArrowRight size={17} />}
        </Button>
        <span className="apply-private"><Lock size={13} /> Private. Read only by the Agentix team.</span>
      </div>
    </form>
  );
}
