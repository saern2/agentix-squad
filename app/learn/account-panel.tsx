'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Notice } from '../member-shell';

/** Small account section under the course grid: shows the email and lets the member change their password. */
export default function AccountPanel({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      const r = await fetch('/api/members/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ current, password: next }) });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) throw new Error(j.error || 'Could not update the password.');
      setCurrent(''); setNext(''); setMsg({ kind: 'success', text: 'Password updated.' });
    } catch (err) { setMsg({ kind: 'error', text: err instanceof Error ? err.message : 'Could not update the password.' }); }
    finally { setBusy(false); }
  }

  return (
    <section className="account">
      <div className="account-row">
        <span className="muted">Signed in as <strong>{email}</strong></span>
        <button type="button" className="text-link small" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Change password'}</button>
      </div>
      {open && (
        <form className="account-form" onSubmit={submit} noValidate>
          <label>Current password<Input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" /></label>
          <label>New password<Input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" /></label>
          {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
          <Button type="submit" size="sm" className="primary-button" disabled={busy || !current || next.length < 8}>{busy ? 'Saving…' : 'Save password'}</Button>
        </form>
      )}
    </section>
  );
}
