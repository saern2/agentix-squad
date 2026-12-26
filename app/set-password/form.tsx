'use client';
import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { post } from '@/lib/post';
import { Notice } from '../member-shell';

export default function PasswordForm({ terms }: { terms: string[] }) {
  const [token, setToken] = useState<string | null>(null), [scholar, setScholar] = useState(false);
  const [password, setPassword] = useState(''), [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { void Promise.resolve().then(() => {
    const p = new URLSearchParams(location.hash.slice(1));
    setScholar(p.has('scholarship')); setToken(p.get('scholarship') ?? p.get('token') ?? '');
    history.replaceState(null, '', location.pathname);
  }); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) { setError('Use at least 8 characters for your password.'); return; }
    if (scholar && !agreed) { setError('Accept the scholarship terms to open your account.'); return; }
    setBusy(true); setError('');
    const r = await post('/api/members/set-password', { token, password, acceptTerms: agreed });
    if (r.ok) { location.assign('/learn'); return; }
    if (r.data.needsTerms) setScholar(true);
    setError(r.error); setBusy(false);
  }
  return (
    <div className="auth">
      <div className="auth-side">
        <div className="eyebrow">MEMBER AREA</div>
        <h1>{scholar ? <>Welcome to <em>the Squad.</em></> : <>Choose your <em>password.</em></>}</h1>
        <p>{scholar ? 'Read the terms, choose a password, and your member account opens.' : 'You will be signed in straight away. Other devices are signed out.'}</p>
      </div>
      <form className="auth-card" onSubmit={submit} noValidate>
        {token === '' && <Notice kind="error">This page needs the full link from your email. Open it again, or use “Forgot password” on the <a href="/login">sign-in page</a>.</Notice>}
        {scholar && <><h2 className="auth-terms-title">Scholarship terms</h2><ul className="auth-terms">{terms.map((t) => <li key={t}>{t}</li>)}</ul></>}
        <label>New password<Input type="password" autoComplete="new-password" maxLength={256} value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="password-hint" /></label>
        <p className="muted small-print" id="password-hint">At least 8 characters. A few unrelated words are easy to remember and hard to guess.</p>
        {scholar && <label className="auth-tick"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} /> I accept the scholarship terms.</label>}
        {error && <Notice kind="error">{error}</Notice>}
        <Button type="submit" className="primary-button" disabled={busy || !token}>{busy ? 'One moment…' : 'Save and open my account'} <ArrowRight size={17} /></Button>
      </form>
    </div>
  );
}
