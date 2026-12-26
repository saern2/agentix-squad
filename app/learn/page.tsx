import { redirect } from 'next/navigation';
import { ArrowUpRight, Clock, Lock, PlayCircle, Sparkles } from 'lucide-react';
import { MemberShell, Notice } from '../member-shell';
import { applicationByMember, currentMember, listCourses, unlockedCourseIds } from '@/lib/members';
import { isLmsOpen } from '@/lib/site-settings';
import { pathwayLabel } from '@/lib/application';
import AccountPanel from './account-panel';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'My courses | Agentix Squad', robots: { index: false, follow: false } };

const notices: Record<string, string> = {
  locked: 'That course is not unlocked for your account yet. Ask the Agentix team for access.',
  pending: 'Your account is still awaiting approval.',
  closed: 'The member area is not open yet. You are on the waitlist.',
  missing: 'That course is no longer available.',
  error: 'We could not open the course just now. Please try again.',
};

export default async function LearnPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const member = await currentMember();
  if (!member) redirect('/login');
  const params = await searchParams;
  const notice = Object.keys(notices).find((k) => params[k] === '1');
  const firstName = member.full_name.split(/\s+/)[0] || '';
  const open = await isLmsOpen();

  /* ---- doors closed: everyone waits, whatever their approval status ---- */
  if (!open) {
    const application = await applicationByMember(member.id).catch(() => null);
    return (
      <MemberShell signedIn>
        <div className="auth-side status-screen">
          <div className="eyebrow">YOU ARE ON THE WAITLIST</div>
          <h1>Hi {firstName}, <em>your place is saved.</em></h1>
          <p>The Agentix Squad member area opens soon. We are reviewing every application personally and will email <strong>{member.email}</strong> the moment your courses are ready.</p>
          {application
            ? <p className="muted"><Sparkles size={15} /> {pathwayLabel(application.pathway)} application received on {new Date(Number(application.created_at)).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
            : <p className="muted"><Clock size={15} /> You have not applied yet. <a href="/apply">Answer the three questions</a> so we know how you want to join.</p>}
        </div>
        <AccountPanel email={member.email} />
      </MemberShell>
    );
  }

  if (member.status !== 'approved') {
    return (
      <MemberShell signedIn>
        <div className="auth-side status-screen">
          <div className="eyebrow">AWAITING APPROVAL</div>
          <h1>Hi {firstName}, <em>you are on the list.</em></h1>
          <p>The Agentix team reviews every new account personally. As soon as yours is approved, your courses appear on this page.</p>
          <p className="muted"><Clock size={15} /> Usually within a few days. Check back after you hear from us.</p>
        </div>
        <AccountPanel email={member.email} />
      </MemberShell>
    );
  }

  let courses: Awaited<ReturnType<typeof listCourses>> = [];
  let unlocked = new Set<string>();
  let loadError = '';
  try { [courses, unlocked] = await Promise.all([listCourses(true), unlockedCourseIds(member.email)]); }
  catch (error) { console.error('Course list failed', error); loadError = 'Courses are temporarily unavailable. Please refresh in a moment.'; }

  return (
    <MemberShell signedIn>
      <div className="page-head">
        <div><div className="eyebrow">YOUR COURSES</div><h1>Welcome{firstName ? `, ${firstName}` : ''}. <em>Pick up where you left off.</em></h1></div>
      </div>
      {notice && <Notice kind="info">{notices[notice]}</Notice>}
      {loadError && <Notice kind="error">{loadError}</Notice>}
      {!loadError && courses.length === 0 && <p className="muted">No courses are published yet. They will appear here the moment the team adds them.</p>}
      <div className="course-grid">
        {courses.map((c) => {
          const can = unlocked.has(c.id);
          const inner = <>
            <span className="course-thumb">
              {c.thumbnail_url ? <img src={c.thumbnail_url} alt="" loading="lazy" /> : <span className="course-thumb-fallback">{c.title.slice(0, 1)}</span>}
              <span className="course-badge">{can ? <><PlayCircle size={14} /> Open</> : <><Lock size={13} /> Locked</>}</span>
            </span>
            <span className="course-body">
              <strong>{c.title}</strong>
              {c.description && <span className="course-text">{c.description}</span>}
              <span className="course-cta">{can ? <>Open in Google Drive <ArrowUpRight size={15} /></> : 'Access granted by the team'}</span>
            </span>
          </>;
          return can
            ? <a key={c.id} className="course-card" href={`/api/members/open?id=${c.id}`} target="_blank" rel="noopener noreferrer">{inner}</a>
            : <div key={c.id} className="course-card is-locked" aria-label={`Locked: ${c.title}`}>{inner}</div>;
        })}
      </div>
      <AccountPanel email={member.email} />
    </MemberShell>
  );
}
