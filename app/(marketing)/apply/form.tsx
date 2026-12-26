'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BUILD_MAX, BUILD_MIN, check, emptyAnswers, gives, goals, hours, mountain, needs, notReady, pathwayLabel, pathways, starts, steps, summary, type Answers, type Field } from '@/lib/application';
import { getOrigins } from '@/lib/origins';
import { post } from '@/lib/post';
import { track } from '@/lib/events';

type Errors = Partial<Record<Field, string>>;
type Sent = { reference: string; emailed: boolean; decideBy: number; answers: Answers };
type Saved = { id: string; answers: Answers; step: number };
const DRAFT = 'agentix-application', SENT = 'agentix-application-sent';
const REVIEW = steps.length - 1;

/** Kept in this tab only, so a reload or the Back button never loses an answer. */
const store = {
  get<T>(key: string): T | null { try { return JSON.parse(sessionStorage.getItem(key) || 'null'); } catch { return null; } },
  set(key: string, value: unknown) { try { if (value) sessionStorage.setItem(key, JSON.stringify(value)); else sessionStorage.removeItem(key); } catch { /* storage switched off */ } },
};

export default function ApplyForm({ initialPath, started, terms, weeklyOpen, emailReady, contact }: {
  initialPath: string; started: string; weeklyOpen: boolean; emailReady: boolean; contact: string;
  terms: { paid: string; scholarship: string };
}) {
  const [answers, setAnswers] = useState<Answers>({ ...emptyAnswers, pathway: initialPath });
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Sent | null>(null);
  const [returning, setReturning] = useState(false);
  const id = useRef(''), trap = useRef<HTMLInputElement>(null), top = useRef<HTMLHeadingElement>(null), summaryBox = useRef<HTMLDivElement>(null);
  const ready = useRef(false), begun = useRef(false), move = useRef(false);

  const restore = useCallback(async () => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const done = store.get<Sent>(SENT), saved = store.get<Saved>(DRAFT);
    id.current = saved?.id || crypto.randomUUID();
    let next: Answers = { ...emptyAnswers, ...saved?.answers }, at = Math.min(saved?.step ?? 0, REVIEW);
    const token = new URLSearchParams(location.hash.slice(1)).get('resume');
    if (token) {
      history.replaceState(null, '', location.pathname + location.search);
      const r = await post<{ answers: Answers }>('/api/applications/resume', { token });
      if (r.ok) {
        next = r.data.answers; id.current = crypto.randomUUID();
        const open = steps.findIndex((s) => Object.keys(check(next, s.fields)).length);
        at = open < 0 ? REVIEW : open;
        setNotice('Your saved answers are back.');
      } else setProblem(r.error);
    } else if (done) { setSent(done); return; }
    ready.current = true;
    setAnswers({ ...next, pathway: (!token && initialPath) || next.pathway, timezone: next.timezone || zone });
    setStep(at);
  }, [initialPath]);
  useEffect(() => { void Promise.resolve().then(restore); }, [restore]);
  useEffect(() => { if (ready.current && !sent) store.set(DRAFT, { id: id.current, answers, step } satisfies Saved); }, [answers, step, sent]);
  useEffect(() => { if (move.current) { move.current = false; top.current?.focus(); top.current?.scrollIntoView({ block: 'start' }); } }, [step, sent]);

  const set = <K extends Field>(key: K, value: Answers[K]) => {
    if (!begun.current) { begun.current = true; track('apply_start', answers.pathway); }
    const next = { ...answers, [key]: value };
    setAnswers(next);
    // A marked problem clears as soon as it is fixed; new ones wait until the visitor continues.
    if (errors[key] && !check(next, [key])[key]) setErrors(({ [key]: _gone, ...rest }) => rest as Errors);
  };
  const go = (to: number) => { move.current = true; setErrors({}); setProblem(''); setNotice(''); setStep(to); };
  const show = (found: Errors) => { setErrors(found); setTimeout(() => summaryBox.current?.focus()); };

  async function next(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setProblem('');
    const found = check(answers, steps[step].fields);
    if (Object.keys(found).length) { for (const f of Object.keys(found)) track('apply_step_error', `${step + 1}:${f}`); show(found); return; }
    if (step < REVIEW) { track('apply_step_complete', `${step + 1}${answers.pathway ? `:${answers.pathway}` : ''}`); go(returning ? REVIEW : step + 1); return; }
    const all = check(answers), bad = steps.findIndex((s) => s.fields.some((f) => all[f]));
    if (bad >= 0 && bad < REVIEW) { move.current = true; setStep(bad); show(all); return; }
    setBusy(true);
    const r = await post<Omit<Sent, 'answers'>>('/api/applications', { id: id.current, started, answers, origins: getOrigins(), website: trap.current?.value });
    setBusy(false);
    if (!r.ok) { setProblem(r.error); if (r.data.errors) show(r.data.errors as Errors); return; }
    const done = { ...r.data, answers };
    store.set(DRAFT, null); store.set(SENT, done); move.current = true; setSent(done);
  }

  if (sent) return <Confirmation sent={sent} heading={top} contact={contact} onRestart={() => { store.set(SENT, null); location.assign('/apply'); }} />;

  const err = (f: Field) => (errors[f] ? <p className="f-error" id={`${f}-error`}>{errors[f]}</p> : null);
  const desc = (f: Field, hint = false) => [hint && `${f}-hint`, errors[f] && `${f}-error`].filter(Boolean).join(' ') || undefined;
  const choice = (f: 'level' | 'goal' | 'hours' | 'start' | 'pathway' | 'need', legend: string, options: typeof goals, hint?: string, compact = false) => (
    <fieldset id={f} tabIndex={-1} aria-describedby={desc(f, !!hint)} className="f-group">
      <legend>{legend}</legend>
      {hint && <p className="f-hint" id={`${f}-hint`}>{hint}</p>}{err(f)}
      <div className={compact ? 'f-cards is-compact' : 'f-cards'}>
        {options.map((o) => <label key={o.value} className="f-card"><input type="radio" name={f} value={o.value} checked={answers[f] === o.value} onChange={() => set(f, o.value)} /><span><strong>{o.title}</strong>{o.text && <small>{o.text}</small>}</span></label>)}
      </div>
    </fieldset>
  );
  const input = (f: 'goalNote' | 'fullName' | 'email' | 'country' | 'timezone' | 'link' | 'whatsapp', label: string, props: React.InputHTMLAttributes<HTMLInputElement>, hint?: string) => (
    <div className="f-field">
      <label htmlFor={f}>{label}</label>
      {hint && <p className="f-hint" id={`${f}-hint`}>{hint}</p>}{err(f)}
      <input id={f} name={f} value={answers[f]} onChange={(e) => set(f, e.target.value)} aria-invalid={!!errors[f] || undefined} aria-describedby={desc(f, !!hint)} {...props} />
    </div>
  );
  const left = BUILD_MIN - answers.build.trim().length;

  return (
    <div className="f">
      {answers.pathway && <p className="m-chosen">Applying for: <strong>{pathwayLabel(answers.pathway)}</strong>{step !== 2 && step !== REVIEW && <span>You can change this in step 3.</span>}</p>}
      <form onSubmit={next} noValidate aria-busy={busy}>
        <p className="f-step">{step < REVIEW ? `Step ${step + 1} of ${REVIEW}` : 'Last look'}</p>
        <div className="f-bar" aria-hidden="true"><span style={{ transform: `scaleX(${(step + 1) / (REVIEW + 1)})` }} /></div>
        <h2 ref={top} tabIndex={-1}>{steps[step].title}</h2>
        {notice && <p className="f-notice" role="status">{notice}</p>}
        {(problem || Object.keys(errors).length > 0) && (
          <div className="f-summary" role="alert" tabIndex={-1} ref={summaryBox}>
            <strong>{problem || 'Please check these answers'}</strong>
            {Object.keys(errors).length > 0 && <ul>{Object.entries(errors).map(([f, text]) => <li key={f}><a href={`#${f}`} onClick={(e) => { e.preventDefault(); const el = document.getElementById(f); (el?.matches('fieldset') ? el.querySelector<HTMLElement>('input') : el)?.focus(); }}>{text}</a></li>)}</ul>}
          </div>
        )}

        {step === 0 && <>
          {choice('level', 'Where are you on the mountain?', mountain)}
          {choice('goal', 'What is your main goal?', goals)}
          {input('goalNote', 'Anything to add about your goal? (optional)', { maxLength: 200, autoComplete: 'off' })}
          {choice('hours', 'How many hours can you give each week?', hours, undefined, true)}
        </>}

        {step === 1 && <>
          {choice('start', 'When can you start?', starts, undefined, true)}
          <div className="f-field">
            <label htmlFor="build">What will you have built in 90 days?</label>
            <p className="f-hint" id="build-hint">One real thing, in plain words. Between {BUILD_MIN} and {BUILD_MAX} characters. This is the only long answer.</p>{err('build')}
            <textarea id="build" rows={6} maxLength={BUILD_MAX} value={answers.build} onChange={(e) => set('build', e.target.value)} aria-invalid={!!errors.build || undefined} aria-describedby={desc('build', true)} />
            <p className="f-count">{left > 0 ? `${left} more characters needed` : `${BUILD_MAX - answers.build.trim().length} characters left`}</p>
          </div>
          <fieldset id="gives" tabIndex={-1} className="f-group" aria-describedby={desc('gives', true)}>
            <legend>What can you give to others here?</legend>
            <p className="f-hint" id="gives-hint">Choose all that fit. Beginners give a lot by asking good questions.</p>{err('gives')}
            <div className="f-cards">{gives.map((o) => <label key={o.value} className="f-card"><input type="checkbox" name="gives" checked={answers.gives.includes(o.value)} onChange={(e) => set('gives', e.target.checked ? [...answers.gives, o.value] : answers.gives.filter((g) => g !== o.value))} /><span><strong>{o.title}</strong></span></label>)}</div>
          </fieldset>
          {weeklyOpen && notReady(answers) && <aside className="f-aside"><strong>Not the right month?</strong><p>You can still apply now. Or <Link href="/#not-ready">get the free weekly email</Link> and apply when you have the time.</p></aside>}
        </>}

        {step === 2 && <>
          {choice('pathway', 'How do you want to join?', pathways, 'Both paths lead to the same program and community. There is nothing to pay now.')}
          {answers.pathway === 'scholarship' && <>
            {choice('need', 'What makes paying hard right now?', needs, 'Choose the closest one. We never ask for documents or income, and this stays confidential.')}
            <p className="f-hint">We also read what you said you can give. You will not be asked twice.</p>
          </>}
        </>}

        {step === 3 && <>
          {input('fullName', 'Full name', { autoComplete: 'name', maxLength: 120 })}
          {input('email', 'Email', { type: 'email', autoComplete: 'email', inputMode: 'email', maxLength: 254, spellCheck: false }, 'We send the decision here.')}
          {input('country', 'Country', { autoComplete: 'country-name', maxLength: 100 })}
          {input('timezone', 'Timezone', { maxLength: 64, spellCheck: false, autoComplete: 'off' }, 'Taken from your device. Change it if it is wrong.')}
          {input('link', 'Link to your work or profile (optional)', { type: 'url', inputMode: 'url', autoComplete: 'url', maxLength: 300, spellCheck: false }, 'A website, GitHub or LinkedIn page, starting with https://')}
          {input('whatsapp', 'WhatsApp number (optional)', { type: 'tel', autoComplete: 'tel', maxLength: 25 }, 'Only used to add you to the member community if you are approved. Include the country code.')}
        </>}

        {step === REVIEW && <>
          <dl className="f-review">{summary(answers).map((r) => <div key={r.field}><dt>{r.label}</dt><dd>{r.value}</dd><dd><button type="button" onClick={() => { setReturning(true); go(r.step); }}>Change<span className="sr-only"> {r.label.toLowerCase()}</span></button></dd></div>)}</dl>
          <div className="f-aside"><strong>{answers.pathway === 'unsure' ? 'The two paths' : pathwayLabel(answers.pathway)}</strong>
            {answers.pathway !== 'scholarship' && <p>{terms.paid}</p>}{answers.pathway !== 'paid' && <p>{terms.scholarship}</p>}</div>
          <div id="conduct-box">{err('conduct')}
            <label className="f-tick"><input id="conduct" type="checkbox" checked={answers.conduct} onChange={(e) => set('conduct', e.target.checked)} aria-invalid={!!errors.conduct || undefined} aria-describedby={desc('conduct')} /><span>My answers are true. If I join, I will take part, treat people with respect and keep other members’ work private unless they share it.</span></label></div>
          {weeklyOpen && <label className="f-tick"><input type="checkbox" checked={answers.weekly} onChange={(e) => set('weekly', e.target.checked)} /><span>Also send me the free weekly email. This does not affect my application. (optional)</span></label>}
        </>}

        <div className="hp" aria-hidden="true"><label>Website<input ref={trap} name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <div className="f-actions">
          <button type="submit" className="m-button" disabled={busy}>{busy ? 'Sending…' : step === REVIEW ? 'Submit application' : returning ? 'Save and check answers' : 'Continue'}</button>
          {step > 0 && step < REVIEW && !returning && <button type="button" className="f-back" onClick={() => go(step - 1)}>Back</button>}
        </div>
        <p className="f-privacy">{step === 3 ? 'We use your contact details only to review your application and reply to you.' : 'Read only by the Agentix Squad team, to decide on your application.'} <a href="/privacy" target="_blank" rel="noopener">Privacy (opens a new tab)</a></p>
      </form>
      {emailReady && step < REVIEW && <SaveForLater answers={answers} />}
    </div>
  );
}

function SaveForLater({ answers }: { answers: Answers }) {
  const [email, setEmail] = useState(''), [busy, setBusy] = useState(false), [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setResult(null);
    const to = email.trim() || answers.email, r = await post('/api/applications/draft', { email: to, answers });
    setBusy(false); setResult(r.ok ? { ok: true, text: `Saved. We sent a link to ${to}. It works for 30 days.` } : { ok: false, text: r.error });
  }
  return (
    <details className="f-later">
      <summary>Save and finish later</summary>
      <form onSubmit={save} noValidate>
        <div className="f-field"><label htmlFor="later-email">Where should we send the link?</label>
          <p className="f-hint" id="later-hint">We keep your answers for 30 days, then delete them.</p>
          <input id="later-email" type="email" autoComplete="email" maxLength={254} value={email || answers.email} onChange={(e) => setEmail(e.target.value)} aria-describedby="later-hint" aria-invalid={result?.ok === false || undefined} /></div>
        <button type="submit" className="m-button m-button-quiet" disabled={busy}>{busy ? 'Saving…' : 'Email me the link'}</button>
        <p role="status" className={result && !result.ok ? 'f-error' : 'f-notice'}>{result?.text}</p>
      </form>
    </details>
  );
}

function Confirmation({ sent, heading, contact, onRestart }: { sent: Sent; heading: React.Ref<HTMLHeadingElement>; contact: string; onRestart: () => void }) {
  const a = sent.answers;
  const by = new Date(sent.decideBy).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  return (
    <div className="f f-done">
      <p className="f-step">Reference {sent.reference}</p>
      <h2 ref={heading} tabIndex={-1}>We have your application, {a.fullName.trim().split(/\s+/)[0]}.</h2>
      <p>A person reads it and replies to <strong>{a.email}</strong> by <strong>{by}</strong>, your time, whatever the decision.</p>
      <h3>In 90 days you want to have built</h3>
      <blockquote>{a.build}</blockquote>
      <h3>What happens next</h3>
      <ol><li>{sent.emailed ? 'We are emailing you a copy of your answers. If it is not there in a few minutes, look in spam.' : `Write down your reference: ${sent.reference}.`}</li><li>A person reads your application. You applied for: {pathwayLabel(a.pathway).toLowerCase()}.</li><li>You get the decision by email. If you are approved, it says how to join. There is nothing to pay before that.</li></ol>
      {contact && <p>Questions? Write to <a href={`mailto:${contact}?subject=${encodeURIComponent(`Application ${sent.reference}`)}`}>{contact}</a>.</p>}
      <details className="f-later"><summary>Your answers</summary><dl className="f-review">{summary(a).map((r) => <div key={r.field}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}</dl></details>
      <button type="button" className="f-back" onClick={onRestart}>Start a new application</button>
    </div>
  );
}
