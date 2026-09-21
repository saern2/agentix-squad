import { redirect } from 'next/navigation';
import { ArrowUpRight, Clock, Lock, PlayCircle } from 'lucide-react';
import { MemberShell, Notice } from '../member-shell';
import { currentMember, isApproved, listCourses, unlockedCourseIds } from '@/lib/members';
import AccountPanel from './account-panel';

export const dynamic = 'force-dynamic';

const notices: Record<string, string> = {
  locked: 'That course is not unlocked for your account yet. Ask the Agentix team for access.',
  pending: 'Your account is still awaiting approval.',
  missing: 'That course is no longer available.',
  error: 'We could not open the course just now. Please try again.',
};

export default async function LearnPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const member = await currentMember();
  if (!member) redirect('/login');
  const params = await searchParams;
  const notice = Object.keys(notices).find((k) => params[k] === '1');
  const firstName = member.full_name.split(/\s+/)[0] || '';

  if (!isApproved(member)) {
    return (
      <MemberShell signedIn>
        <div className="auth-side status-screen">
          <div className="eyebrow">AWAITING APPROVAL</div>
          <h1>Hi {firstName}, <em>you are on the list.</em></h1>
          <p>The Agentix team reviews every new account personally. As soon as yours is approved, your courses appear on this page.</p>
          <p className="muted"><Clock size={15} /> Usually within a few days. Check back after you hear from us.</p>
        </div>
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
          const open = unlocked.has(c.id);
          const inner = <>
            <span className="course-thumb">
              {c.thumbnail_url ? <img src={c.thumbnail_url} alt="" loading="lazy" /> : <span className="course-thumb-fallback">{c.title.slice(0, 1)}</span>}
              <span className="course-badge">{open ? <><PlayCircle size={14} /> Open</> : <><Lock size={13} /> Locked</>}</span>
            </span>
            <span className="course-body">
              <strong>{c.title}</strong>
              {c.description && <span className="course-text">{c.description}</span>}
              <span className="course-cta">{open ? <>Open in Google Drive <ArrowUpRight size={15} /></> : 'Access granted by the team'}</span>
            </span>
          </>;
          return open
            ? <a key={c.id} className="course-card" href={`/api/members/open?id=${c.id}`} target="_blank" rel="noopener noreferrer">{inner}</a>
            : <div key={c.id} className="course-card is-locked" aria-label={`Locked: ${c.title}`}>{inner}</div>;
        })}
      </div>
      <AccountPanel email={member.email} />
    </MemberShell>
  );
}
