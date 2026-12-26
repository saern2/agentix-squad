'use client';
import { useState } from 'react';
import { goals, mountain } from '@/lib/application';
import { post } from '@/lib/post';

export default function WeeklyForm() {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [sentTo, setSentTo] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError('');
    const d = Object.fromEntries(new FormData(e.currentTarget)), r = await post('/api/weekly', d);
    setBusy(false); if (r.ok) setSentTo(String(d.email)); else setError(r.error);
  }
  if (sentTo) return <p className="f-notice" role="status">Check {sentTo}. We sent one email with a link to confirm. Nothing else arrives until you use it.</p>;
  return (
    <form className="f f-weekly" onSubmit={submit} noValidate>
      <div className="f-field"><label htmlFor="w-email">Email</label><input id="w-email" name="email" type="email" autoComplete="email" maxLength={254} required aria-invalid={!!error || undefined} aria-describedby={error ? 'w-error' : undefined} /></div>
      <div className="f-field"><label htmlFor="w-goal">Your goal (optional)</label><select id="w-goal" name="goal" defaultValue=""><option value="">Choose one</option>{goals.map((g) => <option key={g.value} value={g.value}>{g.title}</option>)}</select></div>
      <div className="f-field"><label htmlFor="w-level">Where you are (optional)</label><select id="w-level" name="level" defaultValue=""><option value="">Choose one</option>{mountain.map((g) => <option key={g.value} value={g.value}>{g.title}</option>)}</select></div>
      <div className="hp" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <button type="submit" className="m-button" disabled={busy}>{busy ? 'Sending…' : 'Get the weekly email'}</button>
      {error && <p className="f-error" id="w-error" role="alert">{error}</p>}
      <p className="f-privacy">We use your email only for this. Every email has a link to stop.</p>
    </form>
  );
}
