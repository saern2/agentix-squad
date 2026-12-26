'use client';
import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, DoorClosed, DoorOpen, ImagePlus, KeyRound, Lock, Plus, Trash2, UserCheck, UserX, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Notice } from '../member-shell';
import { openStatuses, pathwayLabel, referenceOf, statuses, statusLabels } from '@/lib/application';
import { ApplicationAnswers, DecisionBox, type Details } from './review';
import { Activity, Security } from './activity';
import { resizeImage } from '@/lib/resize-image';

/* ------------------------------------------------------------------ shared */
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: init?.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json', ...(init?.headers || {}) } : init?.headers });
  const j = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw new Error(j.error || 'Something went wrong. Please retry.');
  return j;
}
const msg = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);
const when = (t: number | null) => (t ? new Date(Number(t)).toLocaleDateString() : '—');

/* ------------------------------------------------------------------ applications (review) */
type Application = { id: string; name: string; email: string; phone: string; country: string; pathway: string; experience: string; story: string | null; scholarship_reason: string; motivation: string; goals: string; example: string; contribution: string; commitment: string; role: string; status: string; notes: string; created_at: number; selection_email_sent_at: number | null; details: string | null; decide_by: number | null; accepted_as: string | null; from_same_email: number; last_email: string | null };
type ApplicationsData = { applications: Application[]; counts: { total: number; pending: number }; emailReady: boolean; settings: { headline: string; description: string }; page: number };

function SelectionEmail({ row, onSaved }: { row: Application; onSaved: () => void }) {
  const [draft, setDraft] = useState<{ to: string; subject: string; body: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function prepare() { setBusy(true); setError(''); try { setDraft(await api('/api/admin/scholarship-email?id=' + encodeURIComponent(row.id))); } catch (e) { setError(msg(e, 'Could not prepare the email.')); } finally { setBusy(false); } }
  async function mark() { setBusy(true); setError(''); try { await api('/api/admin', { method: 'PATCH', body: JSON.stringify({ action: 'email_sent', id: row.id }) }); onSaved(); } catch (e) { setError(msg(e, 'Could not save.')); } finally { setBusy(false); } }
  return (
    <div className="admin-subcard">
      <h4>Scholarship selection email</h4>
      <p className="muted">Prepare a draft, send it from your own email account, then mark it sent.</p>
      {row.selection_email_sent_at && <p className="muted">Marked as sent: {new Date(Number(row.selection_email_sent_at)).toLocaleString()}</p>}
      <Button type="button" size="sm" variant="outline" disabled={busy} onClick={prepare}>Prepare email</Button>
      {draft && <>
        <p><strong>To:</strong> {draft.to}<br /><strong>Subject:</strong> {draft.subject}</p>
        <div className="email-preview">{draft.body}</div>
        <div className="email-actions">
          <Button asChild size="sm"><a href={'mailto:' + encodeURIComponent(draft.to) + '?subject=' + encodeURIComponent(draft.subject) + '&body=' + encodeURIComponent(draft.body)}>Open email draft</a></Button>
          <Button asChild size="sm" variant="outline"><a href={'/api/admin/scholarship-email?id=' + encodeURIComponent(row.id) + '&download=1'}>Download .eml</a></Button>
          <Button size="sm" disabled={busy || !!row.selection_email_sent_at} variant="outline" onClick={mark}>I have sent this email</Button>
        </div>
      </>}
      {error && <Notice kind="error">{error}</Notice>}
    </div>
  );
}

function ReviewForm({ id, pathway, current, initialStatus, initialNotes, onSaved }: { id: string; pathway: string; current: boolean; initialStatus: string; initialNotes: string; onSaved: () => void }) {
  const [status, setStatus] = useState(initialStatus);
  const [notes, setNotes] = useState(initialNotes);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setNotice('');
    try { await api('/api/admin', { method: 'PATCH', body: JSON.stringify({ action: 'review', id, status, notes }) }); setNotice('Saved.'); onSaved(); }
    catch (err) { setNotice(msg(err, 'Could not save.')); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={save} className="review-form">
      <div className="select-field">
        <label id={'status-' + id}>Application status</label>
        <Select value={status} onValueChange={setStatus}><SelectTrigger aria-labelledby={'status-' + id}><SelectValue /></SelectTrigger><SelectContent>{(current ? [...new Set([...openStatuses, initialStatus])] : statuses.filter((s) => s !== 'scholarship_selected' || pathway === 'scholarship')).map((s) => <SelectItem key={s} value={s}>{statusLabels[s]}</SelectItem>)}</SelectContent></Select>
      </div>
      <label>Private notes<Textarea rows={3} maxLength={10000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Your thoughts, questions to follow up, decision." /></label>
      <div className="application-actions"><Button size="sm" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save review'}</Button><span className="muted" role="status">{notice}</span></div>
    </form>
  );
}

function ApplicationRow({ row, emailReady, onSaved }: { row: Application; emailReady: boolean; onSaved: () => void }) {
  const [now] = useState(() => Date.now());
  const details = row.details ? (JSON.parse(row.details) as Details) : null;
  const waiting = !!details && openStatuses.includes(row.status), hoursLeft = Math.round((Number(row.decide_by) - now) / 3_600_000);
  async function remove() {
    if (!window.confirm(`Delete this application from ${row.name}? This cannot be undone. The copy in your Google Sheet stays until you delete it there.`)) return;
    try { await api('/api/admin', { method: 'PATCH', body: JSON.stringify({ action: 'delete_application', id: row.id }) }); onSaved(); } catch (e) { window.alert(msg(e, 'Could not delete.')); }
  }
  const legacy = !row.story;
  const answers: [string, string][] = legacy
    ? [['What they do', row.role], ...(row.scholarship_reason ? [['Scholarship reason', row.scholarship_reason] as [string, string]] : []), ['Motivation', row.motivation], ['Goals', row.goals], ['Example', row.example], ['Contribution', row.contribution], ['Weekly time', row.commitment]]
    : [['Why Agentix Squad, and what they will build', row.story || '']];
  return (
    <article className="app-row">
      <div className="app-row-head">
        <div>
          <strong>{row.name}</strong> <span className={`status-pill small status-app-${row.status}`}>{statusLabels[row.status] || row.status}</span>
          <div className="muted"><a href={'mailto:' + row.email}>{row.email}</a>{row.phone && <> · {row.phone}</>}{row.country && <> · {row.country}</>}</div>
          <div className="muted">{pathwayLabel(row.pathway)} · {row.experience} · {when(row.created_at)}{details && <> · {referenceOf(row.id)}</>}</div>
          {waiting && <div className={hoursLeft < 0 ? 'due is-late' : 'due'}>{hoursLeft < 0 ? `Reply is ${-hoursLeft} hours late. Decide, or tell them you need more time.` : `Reply promised within ${hoursLeft} hours`}</div>}
          {Number(row.from_same_email) > 1 && <div className="muted">{row.from_same_email} applications from this email</div>}
          {emailReady && row.last_email === 'failed' && <div className="due is-late">The last email to this person was not sent</div>}
        </div>
      </div>
      <details className="review-details">
        <summary>Read and review</summary>
        {details ? <ApplicationAnswers details={details} /> : answers.map(([label, value]) => <div key={label}><h4>{label}</h4><p className="review-answer">{value || '—'}</p></div>)}
        {details && <DecisionBox id={row.id} status={row.status} acceptedAs={row.accepted_as} emailReady={emailReady} onSaved={onSaved} />}
        <ReviewForm key={row.status} id={row.id} current={!!details} pathway={row.pathway} initialStatus={row.status} initialNotes={row.notes} onSaved={onSaved} />
        {row.pathway === 'scholarship' && row.status === 'scholarship_selected' && <SelectionEmail row={row} onSaved={onSaved} />}
        <Button type="button" size="sm" variant="ghost" onClick={remove}><Trash2 size={14} /> Delete application</Button>
      </details>
    </article>
  );
}

function Applications({ sheetUrl, webhookConfigured }: { sheetUrl: string; webhookConfigured: boolean }) {
  const [rows, setRows] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [pending, setPending] = useState(0);
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState('open');
  const [emailReady, setEmailReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async (target = 0, pathway = 'open') => {
    setLoading(true); setError('');
    try {
      const d = await api<ApplicationsData>('/api/admin?page=' + target + '&pathway=' + encodeURIComponent(pathway));
      setRows(d.applications); setTotal(d.counts.total); setPending(Number(d.counts.pending) || 0); setPage(target); setFilter(pathway); setEmailReady(d.emailReady);
    } catch (e) { setError(msg(e, 'Unable to load applications.')); } finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(() => load(0, 'open')); }, [load]);
  return (
    <div className="admin-card">
      <div className="admin-header">
        <div><h2>Applications</h2><span className="muted">{loading ? '…' : `${total} total · ${pending} new`}</span></div>
        <div className="row-actions">
          {sheetUrl && <Button asChild size="sm" variant="outline"><a href={sheetUrl} target="_blank" rel="noopener noreferrer">Google Sheet <ArrowUpRight size={14} /></a></Button>}
          <Button size="sm" variant="outline" onClick={() => load(page, filter)} disabled={loading}>Refresh</Button>
        </div>
      </div>
      {!webhookConfigured && <Notice kind="info">The n8n webhook is not connected yet (N8N_WEBHOOK_URL). Applications are saved here only.</Notice>}
      {!emailReady && <Notice kind="info">No email service is connected. Applicants get no automatic confirmation, and you send each decision from your own inbox: decide below, then copy the email we write for you.</Notice>}
      <div className="select-field narrow">
        <label id="filter-label">Show</label>
        <Select value={filter} disabled={loading} onValueChange={(v) => load(0, v)}><SelectTrigger aria-labelledby="filter-label"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="open">Waiting for a decision</SelectItem><SelectItem value="all">All applications</SelectItem><SelectItem value="scholarship">Scholarships</SelectItem><SelectItem value="paid">Annual plan</SelectItem><SelectItem value="unsure">Not sure yet</SelectItem><SelectItem value="network">Earlier applications</SelectItem></SelectContent></Select>
      </div>
      {error ? <Notice kind="error">{error}</Notice> : loading ? <p className="muted">Loading…</p> : rows.length === 0 ? <p className="muted">{filter === 'open' ? 'Nothing is waiting for a decision.' : 'No applications here yet.'}</p> : rows.map((r) => <ApplicationRow key={r.id} row={r} emailReady={emailReady} onSaved={() => load(page, filter)} />)}
      <div className="pagination"><Button size="sm" variant="outline" disabled={loading || page === 0} onClick={() => load(page - 1, filter)}>Previous</Button><span className="muted">Page {page + 1} of {Math.max(1, Math.ceil(total / 50))}</span><Button size="sm" variant="outline" disabled={loading || (page + 1) * 50 >= total} onClick={() => load(page + 1, filter)}>Next</Button></div>
    </div>
  );
}

/* ------------------------------------------------------------------ members (people + their application) */
type MemberApplication = { id: string; pathway: string; experience: string; story: string | null; status: string; notes: string; created_at: number; decided_by_email: number };
type Member = { id: string; email: string; full_name: string; phone: string; country: string; status: 'pending' | 'approved' | 'blocked'; created_at: number; approved_at: number | null; last_login_at: number | null; application: MemberApplication | null };
const memberStatus: Record<Member['status'], string> = { pending: 'Awaiting approval', approved: 'Approved', blocked: 'Paused' };

function MemberRow({ m, busy, onStatus, onReset, onSaved }: { m: Member; busy: boolean; onStatus: (s: Member['status']) => void; onReset: () => void; onSaved: () => void }) {
  const a = m.application;
  return (
    <article className="member-card">
      <div className="member-row">
        <div>
          <strong>{m.full_name || '—'}</strong>
          <div className="muted"><a href={`mailto:${m.email}`}>{m.email}</a>{m.phone && <> · {m.phone}</>}{m.country && <> · {m.country}</>}</div>
          <div className="muted">
            {a ? <><span className={`status-pill small status-app-${a.status}`}>{statusLabels[a.status] || a.status}</span> {pathwayLabel(a.pathway)} · {a.experience} · applied {when(a.created_at)}</> : <span className="status-pill small">Signed up only, no application yet</span>}
            <small> · joined {when(m.created_at)}</small>
          </div>
        </div>
        <span className={`status-pill status-${m.status}`}>{memberStatus[m.status]}</span>
        <div className="row-actions">
          {m.status !== 'approved' && <Button size="sm" className="primary-button" disabled={busy} onClick={() => onStatus('approved')}><UserCheck size={15} /> Approve</Button>}
          {m.status !== 'blocked' && <Button size="sm" variant="outline" disabled={busy} onClick={() => onStatus('blocked')}><UserX size={15} /> {m.status === 'approved' ? 'Pause' : 'Decline'}</Button>}
          <Button size="sm" variant="ghost" disabled={busy} onClick={onReset} aria-label="Reset password"><KeyRound size={15} /></Button>
        </div>
      </div>
      {a && (
        <details className="review-details">
          <summary>Read application and review</summary>
          <h4>Application</h4>
          <p className="review-answer">{a.story || '—'}</p>
          {a.decided_by_email ? <p className="muted">Decisions and emails for this person are under Applications.</p> : <ReviewForm id={a.id} current={false} pathway={a.pathway} initialStatus={a.status} initialNotes={a.notes} onSaved={onSaved} />}
        </details>
      )}
    </article>
  );
}

function Members() {
  const [rows, setRows] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [query, setQuery] = useState('');
  const [reset, setReset] = useState<{ email: string; password: string } | null>(null);
  const load = useCallback(async () => { try { setRows((await api<{ members: Member[] }>('/api/admin/members')).members); setError(''); } catch (e) { setError(msg(e, 'Could not load members.')); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  async function setStatus(id: string, status: Member['status']) { setBusy(id); try { await api('/api/admin/members', { method: 'PATCH', body: JSON.stringify({ action: 'status', id, status }) }); await load(); } catch (e) { setError(msg(e, 'Could not update.')); } finally { setBusy(''); } }
  async function resetPassword(m: Member) {
    if (!window.confirm(`Reset the password for ${m.email}? They will be signed out and need the new temporary password from you.`)) return;
    setBusy(m.id); try { const r = await api<{ password: string }>('/api/admin/members', { method: 'PATCH', body: JSON.stringify({ action: 'reset_password', id: m.id }) }); setReset({ email: m.email, password: r.password }); } catch (e) { setError(msg(e, 'Could not reset.')); } finally { setBusy(''); }
  }
  const q = query.trim().toLowerCase();
  const shown = rows.filter((r) => !q || r.email.includes(q) || r.full_name.toLowerCase().includes(q) || (r.country || '').toLowerCase().includes(q));
  const pending = shown.filter((r) => r.status === 'pending'), rest = shown.filter((r) => r.status !== 'pending');
  const row = (m: Member) => <MemberRow key={m.id} m={m} busy={busy === m.id} onStatus={(s) => setStatus(m.id, s)} onReset={() => resetPassword(m)} onSaved={load} />;
  return (
    <div className="admin-card">
      <div className="admin-header">
        <div><h2>Members</h2><span className="muted">People with a member account. New members appear here once you accept their application.</span></div>
        <div className="row-actions"><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, country" className="search" /><Button size="sm" variant="outline" onClick={load}>Refresh</Button></div>
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      {reset && <Notice kind="success">Temporary password for <strong>{reset.email}</strong>: <code>{reset.password}</code> — send it to them privately. It is shown only once. <button type="button" className="text-link small" onClick={() => setReset(null)}>Dismiss</button></Notice>}
      {loading ? <p className="muted">Loading…</p> : <>
        {pending.length > 0 && <><h3 className="group-title"><Users size={16} /> Awaiting approval · {pending.length}</h3>{pending.map(row)}</>}
        <h3 className="group-title">Approved and paused · {rest.length}</h3>
        {rest.length === 0 && pending.length === 0 && <p className="muted">No members yet. Accept an application and the account appears here.</p>}
        {rest.map(row)}
      </>}
    </div>
  );
}

/* ------------------------------------------------------------------ courses */
type Access = { id: string; course_id: string; email: string; created_at: number };
type Course = { id: string; title: string; description: string; thumbnail_url: string; drive_url: string; sort_order: number; is_published: number; created_at: number; access: Access[] };
type CourseInput = { title: string; description: string; thumbnail_url: string; drive_url: string; is_published: boolean; sort_order: number };
const emptyCourse: CourseInput = { title: '', description: '', thumbnail_url: '', drive_url: '', is_published: true, sort_order: 0 };

function CourseEditor({ course, onDone }: { course?: Course; onDone: () => void }) {
  const [form, setForm] = useState<CourseInput>(course ? { title: course.title, description: course.description, thumbnail_url: course.thumbnail_url, drive_url: course.drive_url, is_published: !!course.is_published, sort_order: course.sort_order } : emptyCourse);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState('');
  const [error, setError] = useState('');
  const set = <K extends keyof CourseInput>(k: K, v: CourseInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  async function upload(file?: File) {
    if (!file) return; setError('');
    try {
      setUploading('Resizing…');
      const small = await resizeImage(file);
      setUploading('Uploading…');
      const fd = new FormData(); fd.append('file', small);
      set('thumbnail_url', (await api<{ url: string }>('/api/media/upload', { method: 'POST', body: fd })).url);
    } catch (e) { setError(msg(e, 'Upload failed.')); } finally { setUploading(''); }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setError(''); setBusy(true);
    try { await api('/api/admin/courses', { method: course ? 'PATCH' : 'POST', body: JSON.stringify({ ...form, id: course?.id }) }); onDone(); }
    catch (err) { setError(msg(err, 'Could not save.')); } finally { setBusy(false); }
  }
  return (
    <form className="course-editor" onSubmit={save} noValidate>
      <div className="course-editor-grid">
        <div className="thumb-picker">
          {form.thumbnail_url ? <img src={form.thumbnail_url} alt="" /> : <span className="thumb-empty"><ImagePlus size={26} /> Thumbnail</span>}
          <label className="thumb-upload"><input type="file" accept="image/*" onChange={(e) => upload(e.target.files?.[0])} disabled={busy || !!uploading} /><span>{uploading || (form.thumbnail_url ? 'Replace image' : 'Upload image')}</span></label>
          <span className="muted small-print">Any size works; it is resized in your browser.</span>
          <Input value={form.thumbnail_url} onChange={(e) => set('thumbnail_url', e.target.value)} placeholder="…or paste an image URL" />
        </div>
        <div>
          <label>Title<Input value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={160} placeholder="e.g. AI Foundations: Week 1" /></label>
          <label>Short description<Textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} maxLength={400} placeholder="One or two lines members see on the card." /></label>
          <label>Google Drive link<Input value={form.drive_url} onChange={(e) => set('drive_url', e.target.value)} placeholder="https://drive.google.com/drive/folders/…" /></label>
          <div className="editor-row">
            <label className="inline">Order<Input type="number" value={form.sort_order} onChange={(e) => set('sort_order', Number(e.target.value) || 0)} min={0} /></label>
            <label className="inline check"><input type="checkbox" checked={form.is_published} onChange={(e) => set('is_published', e.target.checked)} /> Visible to members</label>
          </div>
        </div>
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      <div className="application-actions">
        <Button type="submit" className="primary-button" disabled={busy || !!uploading}>{busy ? 'Saving…' : course ? 'Save changes' : 'Add course'}</Button>
        <Button type="button" variant="ghost" onClick={onDone} disabled={busy}>Cancel</Button>
      </div>
    </form>
  );
}

function AccessList({ course, onChange }: { course: Course; onChange: () => void }) {
  const [text, setText] = useState('');
  const [except, setExcept] = useState('');
  const [showExcept, setShowExcept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  async function run(label: string, fn: () => Promise<string>) { setBusy(true); setNote(''); try { setNote(await fn()); onChange(); } catch (err) { setNote(msg(err, label)); } finally { setBusy(false); } }
  const grant = (e: React.FormEvent) => { e.preventDefault(); run('Could not grant access.', async () => { const r = await api<{ added: number; skipped: number }>('/api/admin/courses/access', { method: 'POST', body: JSON.stringify({ courseId: course.id, emails: text }) }); setText(''); return `Access granted to ${r.added} email${r.added === 1 ? '' : 's'}${r.skipped ? ` (${r.skipped} already had it)` : ''}.`; }); };
  const grantAll = () => { if (!window.confirm(`Grant “${course.title}” to every approved member${except.trim() ? ' except the listed emails' : ''}?`)) return; run('Could not grant access.', async () => { const r = await api<{ added: number; skipped: number; total: number; excluded: number }>('/api/admin/courses/access', { method: 'POST', body: JSON.stringify({ courseId: course.id, all: true, except }) }); setExcept(''); setShowExcept(false); return `Granted to ${r.added} of ${r.total} approved members${r.excluded ? ` (${r.excluded} excluded)` : ''}${r.skipped ? ` (${r.skipped} already had it)` : ''}.`; }); };
  const removeAll = () => { if (!window.confirm(`Remove everyone from “${course.title}”?`)) return; run('Could not remove.', async () => { const r = await api<{ removed: number }>('/api/admin/courses/access', { method: 'DELETE', body: JSON.stringify({ courseId: course.id, all: true }) }); return `Removed ${r.removed} member${r.removed === 1 ? '' : 's'}.`; }); };
  const revoke = (id: string) => run('Could not remove.', async () => { await api('/api/admin/courses/access', { method: 'DELETE', body: JSON.stringify({ id }) }); return ''; });
  return (
    <div className="access">
      <div className="access-bulk">
        <Button type="button" size="sm" className="primary-button" disabled={busy} onClick={grantAll}><Users size={14} /> Grant to all approved members</Button>
        <button type="button" className="text-link small" onClick={() => setShowExcept(!showExcept)}>{showExcept ? 'Hide exceptions' : '…except some'}</button>
        {course.access.length > 0 && <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={removeAll}><Trash2 size={14} /> Remove everyone</Button>}
      </div>
      {showExcept && <label className="access-except">Do not grant to these emails<Textarea value={except} onChange={(e) => setExcept(e.target.value)} rows={2} placeholder="one per line or comma-separated" /></label>}
      <form onSubmit={grant} className="access-form">
        <label><span className="sr-only">Emails to grant</span><Textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="Or grant specific emails: one per line or comma-separated" /></label>
        <Button type="submit" size="sm" variant="outline" disabled={busy || !text.trim()}><Lock size={14} /> Grant these</Button>
      </form>
      {note && <Notice kind="info">{note}</Notice>}
      <div className="access-chips">
        {course.access.length === 0 && <span className="muted">Nobody has access yet.</span>}
        {course.access.map((a) => <span key={a.id} className="chip">{a.email}<button type="button" aria-label={`Remove ${a.email}`} onClick={() => revoke(a.id)} disabled={busy}><X size={12} /></button></span>)}
      </div>
    </div>
  );
}

function Courses() {
  const [rows, setRows] = useState<Course[]>([]);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(async () => { try { setRows((await api<{ courses: Course[] }>('/api/admin/courses')).courses); setError(''); } catch (e) { setError(msg(e, 'Could not load courses.')); } }, []);
  useEffect(() => { load(); }, [load]);
  async function remove(c: Course) { if (!window.confirm(`Delete “${c.title}”? Members lose access to it.`)) return; try { await api('/api/admin/courses', { method: 'DELETE', body: JSON.stringify({ id: c.id }) }); await load(); } catch (e) { setError(msg(e, 'Could not delete.')); } }
  return (
    <div className="admin-card">
      <div className="admin-header"><h2>Courses</h2>{editing !== 'new' && <Button className="primary-button" onClick={() => setEditing('new')}><Plus size={16} /> Add course</Button>}</div>
      {error && <Notice kind="error">{error}</Notice>}
      {editing === 'new' && <CourseEditor onDone={() => { setEditing(null); load(); }} />}
      {rows.length === 0 && editing !== 'new' && <p className="muted">No courses yet. Add your first one: a title, a thumbnail and the Google Drive link.</p>}
      <div className="admin-courses">
        {rows.map((c) => (
          <article key={c.id} className="admin-course">
            {editing === c.id ? <CourseEditor course={c} onDone={() => { setEditing(null); load(); }} /> : <>
              <div className="admin-course-head">
                <span className="course-thumb small">{c.thumbnail_url ? <img src={c.thumbnail_url} alt="" /> : <span className="course-thumb-fallback">{c.title.slice(0, 1)}</span>}</span>
                <div className="admin-course-info">
                  <strong>{c.title}{!c.is_published && <span className="status-pill small">Hidden</span>}</strong>
                  <span className="muted">{c.description || 'No description'}</span>
                  <a href={c.drive_url} target="_blank" rel="noopener noreferrer" className="text-link small">Open Drive folder <ArrowUpRight size={13} /></a>
                </div>
                <div className="row-actions">
                  <Button size="sm" variant="outline" onClick={() => setOpen(open === c.id ? null : c.id)}><Users size={15} /> Access · {c.access.length}</Button>
                  <Button size="sm" variant="outline" onClick={() => setEditing(c.id)}>Edit</Button>
                  <Button size="sm" variant="ghost" aria-label="Delete course" onClick={() => remove(c)}><Trash2 size={15} /></Button>
                </div>
              </div>
              {open === c.id && <AccessList course={c} onChange={load} />}
            </>}
          </article>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ homepage */
function Homepage() {
  const [headline, setHeadline] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => { api<ApplicationsData>('/api/admin?page=0&pathway=all').then((d) => { setHeadline(d.settings.headline); setDescription(d.settings.description); }).catch((e) => setNotice(msg(e, 'Could not load.'))).finally(() => setLoading(false)); }, []);
  async function save(e: React.FormEvent) { e.preventDefault(); setBusy(true); setNotice(''); try { await api('/api/admin', { method: 'PATCH', body: JSON.stringify({ action: 'settings', headline, description }) }); setNotice('Homepage saved.'); } catch (err) { setNotice(msg(err, 'Unable to save.')); } finally { setBusy(false); } }
  return (
    <form className="admin-card" onSubmit={save}>
      <h2>Homepage headline</h2>
      <p className="muted">The first line of the hero and the sentence under it. The line “with people who already climbed.” follows your headline.</p>
      <label>Headline<Input value={headline} onChange={(e) => setHeadline(e.target.value)} required minLength={3} maxLength={50} disabled={loading} /></label>
      <label>Introduction<Textarea value={description} onChange={(e) => setDescription(e.target.value)} required minLength={10} maxLength={260} rows={3} disabled={loading} /></label>
      <div className="application-actions"><Button className="primary-button" disabled={busy || loading} type="submit">{busy ? 'Saving…' : 'Save homepage'}</Button><span className="muted" role="status">{notice}</span></div>
    </form>
  );
}

/* ------------------------------------------------------------------ member area switch */
function LmsSwitch({ initialOpen }: { initialOpen: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function toggle() {
    const next = !open;
    if (!window.confirm(next ? 'Open the member area? Approved members will be able to see and open their courses.' : 'Close the member area? Every member goes back to the waitlist screen until you open it again.')) return;
    setBusy(true); setError('');
    try { await api('/api/admin', { method: 'PATCH', body: JSON.stringify({ action: 'lms', open: next }) }); setOpen(next); }
    catch (e) { setError(msg(e, 'Could not change the member area.')); } finally { setBusy(false); }
  }
  return (
    <div className={open ? 'lms-switch is-open' : 'lms-switch'}>
      <div>
        <strong>{open ? <><DoorOpen size={16} /> Member area is open</> : <><DoorClosed size={16} /> Member area is closed · everyone is on the waitlist</>}</strong>
        <span className="muted">{open ? 'Approved members can sign in and open the courses you have granted.' : 'People can apply, and members see a waitlist screen instead of courses. Accept people and add courses now; open when ready.'}</span>
        {error && <Notice kind="error">{error}</Notice>}
      </div>
      <Button size="sm" className={open ? '' : 'primary-button'} variant={open ? 'outline' : 'default'} disabled={busy} onClick={toggle}>{busy ? 'Saving…' : open ? 'Close member area' : 'Open member area'}</Button>
    </div>
  );
}

/* ------------------------------------------------------------------ panel */
export default function Admin({ sheetUrl, webhookConfigured, initialLmsOpen }: { sheetUrl: string; webhookConfigured: boolean; initialLmsOpen: boolean }) {
  return <>
    <div className="page-head"><div><div className="eyebrow">Admin</div><h1>Members, applications, courses.</h1></div></div>
    <LmsSwitch initialOpen={initialLmsOpen} />
    <Tabs defaultValue="applications">
      <TabsList><TabsTrigger value="applications">Applications</TabsTrigger><TabsTrigger value="members">Members</TabsTrigger><TabsTrigger value="courses">Courses</TabsTrigger><TabsTrigger value="homepage">Homepage</TabsTrigger><TabsTrigger value="activity">Activity</TabsTrigger><TabsTrigger value="security">Security</TabsTrigger></TabsList>
      <TabsContent value="members"><Members /></TabsContent>
      <TabsContent value="applications"><Applications sheetUrl={sheetUrl} webhookConfigured={webhookConfigured} /></TabsContent>
      <TabsContent value="courses"><Courses /></TabsContent>
      <TabsContent value="homepage"><Homepage /></TabsContent>
      <TabsContent value="activity"><Activity /></TabsContent>
      <TabsContent value="security"><Security /></TabsContent>
    </Tabs>
    <p className="muted small-print">Accepting a scholarship opens a member account. For the annual plan, open it once you have received the payment. Granting access on a course unlocks its Drive link.</p>
  </>;
}
