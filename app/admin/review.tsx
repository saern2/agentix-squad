'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Notice } from '../member-shell';
import { decisions, summary, titleOf, needs, type Answers, type Decision } from '@/lib/application';
import { post } from '@/lib/post';

export type Details = { answers: Answers; weekly: boolean; origins: Record<string, string> };
const labels: Record<Decision, string> = { accept_paid: 'Accept, annual plan', accept_scholarship: 'Accept, scholarship', waitlist: 'Waitlist', decline: 'Not this time', delay: 'Need more time' };

export function ApplicationAnswers({ details }: { details: Details }) {
  const from = Object.entries(details.origins ?? {}).map(([k, v]) => `${k.replace('utm_', '')}: ${v}`).join(', ');
  return <dl className="admin-answers">
    {summary(details.answers).map((r) => <div key={r.field}><dt>{r.label}</dt><dd>{r.field === 'link' && details.answers.link ? <a href={details.answers.link} target="_blank" rel="noopener noreferrer nofollow">{r.value}</a> : r.field === 'need' ? `${titleOf(needs, r.value)} (confidential)` : r.value}</dd></div>)}
    {from && <div><dt>Came from</dt><dd>{from}</dd></div>}
  </dl>;
}

/** Choose, read the exact email, then send. Nothing changes until "Send". */
type Mail = { to: string; subject: string; text: string };

export function DecisionBox({ id, status, acceptedAs, emailReady, onSaved }: { id: string; status: string; acceptedAs: string | null; emailReady: boolean; onSaved: () => void }) {
  const [choice, setChoice] = useState<Decision | null>(null), [note, setNote] = useState('');
  const [mail, setMail] = useState<Mail | null>(null), [byHand, setByHand] = useState<Mail | null>(null), [copied, setCopied] = useState('');
  const [busy, setBusy] = useState(false), [result, setResult] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const accepted = status === 'accepted', options = decisions.filter((d) => (accepted ? d === `accept_${acceptedAs}` : d !== 'delay' || ['new', 'reviewing', 'shortlisted'].includes(status)));
  async function preview(d: Decision) {
    setChoice(d); setBusy(true); setResult(null);
    const r = await post<Mail>('/api/admin/decide', { action: 'preview', id, decision: d, note });
    setBusy(false); if (r.ok) setMail(r.data); else setResult({ kind: 'error', text: r.error });
  }
  async function send(body: object) {
    setBusy(true); setResult(null);
    const r = await post<{ emailed: boolean; byHand?: Mail }>('/api/admin/decide', { id, ...body });
    setBusy(false);
    if (!r.ok) { setResult({ kind: 'error', text: r.error }); return; }
    setMail(null); setChoice(null);
    if (r.data.byHand) { setByHand(r.data.byHand); setCopied(''); return; }
    setResult(r.data.emailed ? { kind: 'success', text: 'Saved and emailed.' } : { kind: 'error', text: 'Saved, but the email was not sent. Choose the same decision again to retry.' });
    if (r.data.emailed) onSaved();
  }
  return (
    <div className="admin-subcard">
      <h4>{accepted ? 'Accepted' : 'Decide'}</h4>
      <p className="muted">{accepted ? 'Send the acceptance again if they did not get it.' : 'Each choice shows you the email first.'}{!emailReady && ' After you save, you send it yourself from your inbox.'}</p>
      <div className="email-actions">{options.map((d) => <Button key={d} type="button" size="sm" variant={choice === d ? 'default' : 'outline'} disabled={busy || !!byHand} onClick={() => preview(d)}>{accepted ? 'Send acceptance again' : labels[d]}</Button>)}
        {accepted && acceptedAs === 'paid' && <Button type="button" size="sm" disabled={busy || !!byHand} onClick={() => { if (window.confirm('Open the member account? Do this only after you have received the payment.')) void send({ action: 'open_account' }); }}>Payment received, open account</Button>}
      </div>
      {mail && choice && <>
        <label className="decision-note">Your own line to them (optional)<Textarea rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Shown in the email. Something specific to this person." /></label>
        <p className="muted"><strong>To:</strong> {mail.to}<br /><strong>Subject:</strong> {mail.subject}</p>
        <div className="email-preview">{mail.text}</div>
        <div className="email-actions"><Button type="button" size="sm" className="primary-button" disabled={busy} onClick={() => send({ action: 'send', decision: choice, note })}>{busy ? 'Saving…' : emailReady ? 'Save and send' : 'Save and get the email'}</Button><Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => preview(choice)}>Update preview</Button><Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => { setMail(null); setChoice(null); }}>Cancel</Button></div>
      </>}
      {byHand && <>
        <Notice kind="success">Saved. Now send this email yourself: they have not been told yet.</Notice>
        <p className="muted"><strong>To:</strong> {byHand.to}<br /><strong>Subject:</strong> {byHand.subject}</p>
        <div className="email-preview">{byHand.text}</div>
        <div className="email-actions">
          <Button type="button" size="sm" className="primary-button" onClick={() => navigator.clipboard.writeText(byHand.text).then(() => setCopied('Message copied.'), () => setCopied('Copying was blocked. Select the text above and copy it.'))}>Copy the message</Button>
          {/* The message holds a private link, so it is pasted and never put in a web address. */}
          <Button asChild size="sm" variant="outline"><a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(byHand.to)}&su=${encodeURIComponent(byHand.subject)}`} target="_blank" rel="noopener noreferrer">Open Gmail</a></Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => { setByHand(null); onSaved(); }}>I have sent it</Button>
        </div>
        <p className="muted" role="status">{copied}</p>
      </>}
      {result && <Notice kind={result.kind}>{result.text}</Notice>}
    </div>
  );
}
