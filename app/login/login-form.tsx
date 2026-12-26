'use client';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { post } from '@/lib/post';
import { Notice } from '../member-shell';

export default function LoginForm({ configured }: { configured: boolean }) {
  const [forgot, setForgot] = useState(false), [sent, setSent] = useState(false);
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    const r = forgot ? await post('/api/members/forgot', { email }) : await post('/api/members/login', { email, password });
    if (r.ok && !forgot) { window.location.assign('/learn'); return; }
    setBusy(false);
    if (r.ok) setSent(true); else setError(r.error);
  }
  const turn = () => { setForgot(!forgot); setSent(false); setError(''); };

  return (
    <div className="auth">
      <div className="auth-side">
        <div className="eyebrow">MEMBER AREA</div>
        <h1>{forgot ? <>Get a new <em>password.</em></> : <>Welcome <em>back.</em></>}</h1>
        <p>{forgot ? 'We email you a link to choose a new one. It works for one hour.' : 'Sign in to open your courses.'}</p>
      </div>
      <form className="auth-card" onSubmit={submit} noValidate>
        {!configured && <Notice kind="error">Member accounts are not configured on this server yet.</Notice>}
        <label>Email<Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={254} /></label>
        {!forgot && <label>Password<Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" maxLength={256} /></label>}
        {error && <Notice kind="error">{error}</Notice>}
        {sent && <Notice kind="success">If {email.trim()} has an account, a link is on its way. Look in spam if it is not there in a few minutes.</Notice>}
        <Button type="submit" className="primary-button" disabled={busy || !configured}>{busy ? 'One moment…' : forgot ? 'Email me a link' : 'Sign in'} <ArrowRight size={17} /></Button>
        <div className="auth-links">
          <button type="button" className="text-link small" onClick={turn}>{forgot ? 'Back to sign in' : 'Forgot password?'}</button>
          <span>Not a member yet? <a href="/apply">Apply for membership</a>. Your account opens once you are approved.</span>
        </div>
      </form>
    </div>
  );
}
