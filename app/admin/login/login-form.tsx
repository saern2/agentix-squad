'use client';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Notice } from '../../member-shell';

export default function LoginForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: data.get('email'), password: data.get('password') }) });
      if (!response.ok) { const result = (await response.json().catch(() => ({}))) as { error?: string }; throw new Error(result.error || 'Sign in failed.'); }
      window.location.assign('/admin');
    } catch (e) { setError(e instanceof Error ? e.message : 'Sign in failed.'); setBusy(false); }
  }
  return (
    <form onSubmit={submit}>
      <label>Email<Input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
      <label>Password<Input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
      {error && <Notice kind="error">{error}</Notice>}
      <Button className="primary-button" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} /></Button>
    </form>
  );
}
