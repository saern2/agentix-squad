'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { post } from '@/lib/post';

/** Changing a subscription takes a click, because mail scanners open links on their own. */
export default function Manage() {
  const [link, setLink] = useState<{ action: 'confirm' | 'stop'; token: string } | null | undefined>(undefined);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [done, setDone] = useState(false);
  useEffect(() => { void Promise.resolve().then(() => {
    const p = new URLSearchParams(location.hash.slice(1)), action = p.has('confirm') ? 'confirm' : p.has('stop') ? 'stop' : null;
    setLink(action ? { action, token: p.get(action)! } : null);
  }); }, []);
  async function run() { setBusy(true); setError(''); const r = await post('/api/weekly/manage', link); setBusy(false); if (r.ok) setDone(true); else setError(r.error); }

  if (link === undefined) return <h1>Your weekly email</h1>;
  if (!link) return <><h1>This link <em>is incomplete.</em></h1><p className="m-lead">Open the full link from the email, or <Link href="/#not-ready">sign up again</Link>.</p></>;
  if (done && link.action === 'stop') return <><h1>You are <em>unsubscribed.</em></h1><p className="m-lead" role="status">We will not send you the weekly email again.</p></>;
  if (done) return <>
    <h1>You are in. <em>Start with this.</em></h1>
    <p className="m-lead" role="status">Your email is confirmed. Here is something to do before the first one arrives.</p>
    <h2>One useful thing in a week</h2>
    <ol className="f-plan">
      <li><strong>Pick one task you did at least twice last week.</strong> Small and boring is good: a reply you keep rewriting, notes you keep tidying.</li>
      <li><strong>Write down what a good result looks like.</strong> Three plain rules are enough. You will check the AI against them.</li>
      <li><strong>Do it once with AI, using a real example.</strong> Leave out private details about other people.</li>
      <li><strong>Mark what was wrong, and change your instructions.</strong> Change one thing at a time so you know what helped.</li>
      <li><strong>Run it on three more examples.</strong> If two of the three pass your rules, keep it. If not, choose a smaller task.</li>
      <li><strong>Write five lines about it.</strong> The task, what you tried, what failed, what works now, what you would do next.</li>
    </ol>
    <p>Those five lines are your first piece of work to show. <Link href="/apply">Apply when you want people to look at it with you</Link>.</p>
  </>;
  return <>
    <h1>{link.action === 'confirm' ? <>One click <em>to confirm.</em></> : <>Stop the <em>weekly email?</em></>}</h1>
    <p className="m-lead">{link.action === 'confirm' ? 'We send one email a week, and you can stop it at any time.' : 'You will not be asked to sign in or explain why.'}</p>
    <button type="button" className="m-button" disabled={busy} onClick={run}>{busy ? 'One moment…' : link.action === 'confirm' ? 'Yes, send me the weekly email' : 'Stop the weekly email'}</button>
    {error && <p className="f-error" role="alert">{error}</p>}
  </>;
}
