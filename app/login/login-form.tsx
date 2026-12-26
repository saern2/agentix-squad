'use client';
import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Notice } from '../member-shell';

type Mode = 'signin' | 'signup';

export default function LoginForm({ configured }: { configured: boolean }) {
  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('mode') === 'signup') setMode('signup');
    if (q.get('email')) setEmail(q.get('email') || '');
    if (q.get('name')) setName(q.get('name') || '');
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      if (mode === 'signup' && name.trim().length < 2) throw new Error('Enter your name.');
      if (mode === 'signup' && password.length < 8) throw new Error('Use at least 8 characters for your password.');
      const response = await fetch(mode === 'signin' ? '/api/members/login' : '/api/members/signup', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mode === 'signin' ? { email, password } : { fullName: name.trim(), email, password }),
      });
      const json = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(json.error || 'Something went wrong. Please try again.');
      window.location.assign('/learn');
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.'); setBusy(false); }
  }

  return (
    <div className="auth">
      <div className="auth-side">
        <div className="eyebrow">MEMBER AREA</div>
        <h1>{mode === 'signin' ? <>Welcome <em>back.</em></> : <>Create your <em>member account.</em></>}</h1>
        <p>{mode === 'signin' ? 'Sign in to open your courses.' : 'Your account is reviewed by the Agentix team. Once approved, your courses appear here.'}</p>
      </div>
      <form className="auth-card" onSubmit={submit} noValidate>
        {!configured && <Notice kind="error">Member accounts are not configured on this server yet.</Notice>}
        <div className="auth-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'is-active' : ''} onClick={() => { setMode('signin'); setError(''); }}>Sign in</button>
          <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'is-active' : ''} onClick={() => { setMode('signup'); setError(''); }}>Create account</button>
        </div>
        {mode === 'signup' && <label>Full name<Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} placeholder="Your name" /></label>}
        <label>Email<Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={254} placeholder="you@example.com" /></label>
        <label>Password<Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} maxLength={256} placeholder={mode === 'signin' ? 'Your password' : 'At least 8 characters'} /></label>
        {error && <Notice kind="error">{error}</Notice>}
        <Button type="submit" className="primary-button" disabled={busy || !configured}>
          {busy ? 'One moment…' : mode === 'signin' ? 'Sign in' : 'Create account'} <ArrowRight size={17} />
        </Button>
        <div className="auth-links">
          {mode === 'signin'
            ? <span>Forgot your password? Message the Agentix team and we will reset it for you.</span>
            : <span>New here? Start with the <a href="/#apply">two-minute application</a>.</span>}
        </div>
      </form>
    </div>
  );
}
