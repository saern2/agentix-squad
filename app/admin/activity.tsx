'use client';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Notice } from '../member-shell';
import { post } from '@/lib/post';

type Data = { provider: string | null; subscribers: number; events: { name: string; detail: string; n: number }[]; emails: { id: string; kind: string; recipient: string; status: string; error: string; created_at: number }[]; log: { id: number; at: number; action: string; target: string; detail: string }[] };
const time = (t: number) => new Date(Number(t)).toLocaleString();
async function get<T>(url: string): Promise<T> { const r = await fetch(url), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Could not load.'); return j; }

export function Activity() {
  const [d, setD] = useState<Data | null>(null), [error, setError] = useState('');
  const load = useCallback(async () => { try { setD(await get<Data>('/api/admin/activity')); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load.'); } }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  if (!d) return <div className="admin-card">{error ? <Notice kind="error">{error}</Notice> : <p className="muted">Loading…</p>}</div>;
  const sum = (name: string) => d.events.filter((e) => e.name === name).reduce((n, e) => n + Number(e.n), 0);
  const step = (i: number) => d.events.filter((e) => e.name === 'apply_step_complete' && e.detail.startsWith(String(i))).reduce((n, e) => n + Number(e.n), 0);
  const stuck = d.events.filter((e) => e.name === 'apply_step_error').slice(0, 5);
  return (
    <div className="admin-card">
      <div className="admin-header"><div><h2>Activity</h2><span className="muted">Last 30 days. Counts only, nothing about who.</span></div><Button size="sm" variant="outline" onClick={load}>Refresh</Button></div>
      {error && <Notice kind="error">{error}</Notice>}
      <div className="admin-scroll"><table className="admin-table"><caption>Application funnel</caption><thead><tr><th>Apply clicks</th><th>Started</th><th>Step 1</th><th>Step 2</th><th>Step 3</th><th>Step 4</th><th>Submitted</th><th>Decisions</th></tr></thead>
        <tbody><tr><td>{sum('cta_click')}</td><td>{sum('apply_start')}</td>{[1, 2, 3, 4].map((i) => <td key={i}>{step(i)}</td>)}<td>{sum('apply_submit')}</td><td>{sum('decision_sent')}</td></tr></tbody></table></div>
      {stuck.length > 0 && <p className="muted">Questions people got stuck on most: {stuck.map((e) => `${e.detail.split(':')[1]} (${e.n})`).join(', ')}.</p>}
      <p className="muted">Weekly email: {d.subscribers} confirmed, {sum('waitlist_submit')} sign-ups in this period.</p>
      <h3 className="group-title">Emails sent by the site</h3>
      <p className="muted">{d.provider ? `Connected through ${d.provider === 'n8n' ? 'n8n' : 'Resend'}.` : 'No email service is connected, so applicants are not emailed.'}</p>
      <div className="admin-scroll"><table className="admin-table"><thead><tr><th>When</th><th>Email</th><th>To</th><th>Result</th></tr></thead><tbody>{d.emails.map((e) => <tr key={e.id}><td>{time(e.created_at)}</td><td>{e.kind.replace(/_/g, ' ')}</td><td>{e.recipient}</td><td>{e.status === 'sent' ? 'Sent' : `Failed: ${e.error}`}</td></tr>)}</tbody></table></div>
      <h3 className="group-title">Admin log</h3>
      <div className="admin-scroll"><table className="admin-table"><thead><tr><th>When</th><th>Action</th><th>Item</th><th>Detail</th></tr></thead><tbody>{d.log.map((l) => <tr key={l.id}><td>{time(l.at)}</td><td>{l.action.replace(/[._]/g, ' ')}</td><td>{l.target}</td><td>{l.detail}</td></tr>)}</tbody></table></div>
    </div>
  );
}

export function Security() {
  const [status, setStatus] = useState<{ enabled: boolean; recoveryLeft: number } | null>(null);
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null), [recovery, setRecovery] = useState<string[] | null>(null);
  const [password, setPassword] = useState(''), [code, setCode] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const load = useCallback(async () => { try { setStatus(await get('/api/admin/mfa')); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load.'); } }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  async function send(e: React.FormEvent, body: object, done: (data: Record<string, unknown>) => void) {
    e.preventDefault(); setBusy(true); setError('');
    const r = await post('/api/admin/mfa', body); setBusy(false); setCode('');
    if (r.ok) { setPassword(''); done(r.data); } else setError(r.error);
  }
  const passwordField = <label>Your admin password<Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>;
  const codeField = (label: string) => <label>{label}<Input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" inputMode="text" maxLength={24} /></label>;
  return (
    <div className="admin-card admin-narrow">
      <h2>Two-step sign-in</h2>
      <p className="muted">After your password, sign-in asks for a six-digit code from an app on your phone, such as Google Authenticator. A stolen password alone is then not enough.</p>
      {error && <Notice kind="error">{error}</Notice>}
      {recovery ? <>
        <Notice kind="success">Two-step sign-in is on.</Notice>
        <h3>Save these recovery codes now</h3><p className="muted">Each works once if you lose your phone. They are not shown again. Keep them somewhere other than your phone.</p>
        <pre className="recovery-codes">{recovery.join('\n')}</pre>
        <Button type="button" onClick={() => { setRecovery(null); void load(); }}>I have saved them</Button>
      </> : setup ? <form onSubmit={(e) => send(e, { action: 'confirm', code }, (d) => { setSetup(null); setRecovery(d.recovery as string[]); })}>
        <p>1. In your authenticator app, add an account and scan this code.</p>
        <img src={setup.qr} width={220} height={220} alt="QR code for your authenticator app. The same key is written below." className="qr" />
        <p className="muted">Cannot scan? Type this key: <code>{setup.secret}</code></p>
        <p>2. Enter the six digits the app shows.</p>
        {codeField('Code from the app')}
        <Button type="submit" className="primary-button" disabled={busy || !code.trim()}>Turn on two-step sign-in</Button>
      </form> : status?.enabled ? <form onSubmit={(e) => send(e, { action: 'disable', password, code }, () => void load())}>
        <Notice kind="success">Two-step sign-in is on. {status.recoveryLeft} recovery codes left.</Notice>
        <p className="muted">To change phones or get new recovery codes, turn it off and on again.</p>
        {passwordField}{codeField('Code from the app, or a recovery code')}
        <Button type="submit" variant="outline" disabled={busy || !password || !code.trim()}>Turn off two-step sign-in</Button>
      </form> : status && <form onSubmit={(e) => send(e, { action: 'start', password }, (d) => setSetup(d as { secret: string; qr: string }))}>
        <Notice kind="info">Two-step sign-in is off.</Notice>
        {passwordField}<Button type="submit" className="primary-button" disabled={busy || !password}>Set it up</Button>
      </form>}
    </div>
  );
}
