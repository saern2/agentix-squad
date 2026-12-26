'use client';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Notice } from '../../member-shell';

export default function LoginForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mfa, setMfa] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: data.get('email'), password: data.get('password'), code: data.get('code') || undefined }) });
      if (!response.ok) { const result = (await response.json().catch(() => ({}))) as { error?: string; mfa?: boolean }; if (result.mfa && !mfa) { setMfa(true); setBusy(false); return; } throw new Error(result.error || 'Sign in failed.'); }
      window.location.assign('/admin');
    } catch (e) { setError(e instanceof Error ? e.message : 'Sign in failed.'); setBusy(false); }
  }
  return (
    <form onSubmit={submit}>
      <label>Email<Input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
      <label>Password<Input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
      {mfa && <label>Code from your authenticator app<Input name="code" autoComplete="one-time-code" autoFocus required maxLength={24} aria-describedby="code-hint" /><span id="code-hint" className="muted small-print">No phone? Enter a recovery code instead.</span></label>}
      {error && <Notice kind="error">{error}</Notice>}
      <Button className="primary-button" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} /></Button>
    </form>
  );
}
