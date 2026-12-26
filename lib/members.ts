import { cookies } from 'next/headers';
import { randomUUID } from 'node:crypto';
import { database } from './database';
import { MEMBER_COOKIE, passwordVersion, readMemberSession } from './member-session';

export type MemberStatus = 'pending' | 'approved' | 'blocked';
export type Member = { id: string; email: string; full_name: string; phone: string; country: string; password_hash: string; status: MemberStatus; created_at: number; approved_at: number | null; last_login_at: number | null };
export type PublicMember = Omit<Member, 'password_hash'>;
export type ApplicationSummary = { id: string; pathway: string; experience: string; story: string | null; status: string; notes: string; created_at: number; decided_by_email: number };
export type MemberWithApplication = PublicMember & { application: ApplicationSummary | null };
export type Course = { id: string; title: string; description: string; thumbnail_url: string; drive_url: string; sort_order: number; is_published: number; created_at: number };
export type CourseAccess = { id: string; course_id: string; email: string; created_at: number };

export const publicMember = ({ password_hash: _omit, ...m }: Member): PublicMember => { void _omit; return m; };
export const normalizeEmail = (e: string) => e.trim().toLowerCase();

/* ---------- members ---------- */
export async function memberByEmail(email: string) {
  return database().prepare('SELECT * FROM members WHERE email=?').bind(normalizeEmail(email)).first<Member>();
}
export async function memberById(id: string) {
  return database().prepare('SELECT * FROM members WHERE id=?').bind(id).first<Member>();
}
export async function createMember(input: { email: string; fullName: string; passwordHash: string; phone?: string; country?: string }) {
  const id = randomUUID();
  await database().prepare('INSERT INTO members (id,email,full_name,phone,country,password_hash,status,created_at) VALUES (?,?,?,?,?,?,?,?)')
    .bind(id, normalizeEmail(input.email), input.fullName, input.phone || '', input.country || '', input.passwordHash, 'pending', Date.now()).run();
  return (await memberById(id))!;
}
export async function updateMemberContact(id: string, phone: string, country: string) {
  await database().prepare('UPDATE members SET phone=?, country=? WHERE id=?').bind(phone, country, id).run();
}
export async function touchLogin(id: string) { await database().prepare('UPDATE members SET last_login_at=? WHERE id=?').bind(Date.now(), id).run(); }
export async function setMemberStatus(id: string, status: MemberStatus) {
  const r = await database().prepare('UPDATE members SET status=?, approved_at=CASE WHEN ?="approved" THEN COALESCE(approved_at,?) ELSE approved_at END WHERE id=?').bind(status, status, Date.now(), id).run();
  return r.meta.changes > 0;
}
export async function setMemberPassword(id: string, passwordHash: string) {
  const r = await database().prepare('UPDATE members SET password_hash=? WHERE id=?').bind(passwordHash, id).run();
  return r.meta.changes > 0;
}
/** Every member, newest first, each with their latest application (if any). */
export async function listMembers(): Promise<MemberWithApplication[]> {
  const { results: members } = await database().prepare('SELECT id,email,full_name,phone,country,status,created_at,approved_at,last_login_at FROM members ORDER BY FIELD(status,"pending","approved","blocked"), created_at DESC').all<PublicMember>();
  const { results: apps } = await database().prepare('SELECT id,member_id,email,pathway,experience,story,status,notes,created_at,(details IS NOT NULL) AS decided_by_email FROM applications WHERE member_id IS NOT NULL OR email IN (SELECT email FROM members) ORDER BY created_at DESC').all<ApplicationSummary & { member_id: string | null; email: string }>();
  const byMember = new Map<string, ApplicationSummary>();
  const byEmail = new Map<string, ApplicationSummary>();
  for (const a of apps) {
    const { member_id, email, ...summary } = a;
    if (member_id && !byMember.has(member_id)) byMember.set(member_id, summary);
    if (!byEmail.has(email)) byEmail.set(email, summary);
  }
  return members.map((m) => ({ ...m, application: byMember.get(m.id) ?? byEmail.get(m.email) ?? null }));
}
export async function applicationByMember(memberId: string) {
  return database().prepare('SELECT id,pathway,experience,story,status,notes,created_at,(details IS NOT NULL) AS decided_by_email FROM applications WHERE member_id=? ORDER BY created_at DESC LIMIT 1').bind(memberId).first<ApplicationSummary>();
}
/** A scholarship was approved but its terms have not been accepted yet. */
export async function unacceptedScholarship(memberId: string) {
  return !!(await database().prepare("SELECT id FROM applications WHERE member_id=? AND accepted_as='scholarship' AND terms_accepted_at IS NULL").bind(memberId).first());
}
export async function acceptScholarshipTerms(memberId: string) {
  await database().prepare("UPDATE applications SET terms_accepted_at=? WHERE member_id=? AND accepted_as='scholarship' AND terms_accepted_at IS NULL").bind(Date.now(), memberId).run();
}
export async function approvedMemberEmails() {
  const { results } = await database().prepare('SELECT email FROM members WHERE status="approved"').all<{ email: string }>();
  return results.map((r) => r.email);
}

/** The signed-in member for the current request, or null. Blocked members are treated as signed out. */
export async function currentMember(): Promise<Member | null> {
  const session = readMemberSession((await cookies()).get(MEMBER_COOKIE)?.value);
  if (!session) return null;
  try {
    const member = await memberById(session.id);
    if (!member || member.status === 'blocked' || passwordVersion(member.password_hash) !== session.ver) return null;
    return member;
  } catch { return null; }
}
export const isApproved = (m: Member | null): m is Member => !!m && m.status === 'approved';

/* ---------- courses ---------- */
export async function listCourses(publishedOnly: boolean) {
  const { results } = await database().prepare(`SELECT * FROM courses ${publishedOnly ? 'WHERE is_published=1' : ''} ORDER BY sort_order, created_at`).all<Course>();
  return results;
}
export async function courseById(id: string) { return database().prepare('SELECT * FROM courses WHERE id=?').bind(id).first<Course>(); }
export async function createCourse(c: Omit<Course, 'id' | 'created_at'>) {
  const id = randomUUID();
  await database().prepare('INSERT INTO courses (id,title,description,thumbnail_url,drive_url,sort_order,is_published,created_at) VALUES (?,?,?,?,?,?,?,?)')
    .bind(id, c.title, c.description, c.thumbnail_url, c.drive_url, c.sort_order, c.is_published, Date.now()).run();
  return id;
}
export async function updateCourse(id: string, c: Omit<Course, 'id' | 'created_at'>) {
  const r = await database().prepare('UPDATE courses SET title=?,description=?,thumbnail_url=?,drive_url=?,sort_order=?,is_published=? WHERE id=?')
    .bind(c.title, c.description, c.thumbnail_url, c.drive_url, c.sort_order, c.is_published, id).run();
  return r.meta.changes > 0;
}
export async function deleteCourse(id: string) { return (await database().prepare('DELETE FROM courses WHERE id=?').bind(id).run()).meta.changes > 0; }

/* ---------- access ---------- */
export async function listAccess() {
  const { results } = await database().prepare('SELECT * FROM course_access ORDER BY created_at DESC').all<CourseAccess>();
  return results;
}
export async function unlockedCourseIds(email: string) {
  const { results } = await database().prepare('SELECT course_id FROM course_access WHERE email=?').bind(normalizeEmail(email)).all<{ course_id: string }>();
  return new Set(results.map((r) => r.course_id));
}
export async function hasAccess(courseId: string, email: string) {
  return !!(await database().prepare('SELECT id FROM course_access WHERE course_id=? AND email=?').bind(courseId, normalizeEmail(email)).first());
}
export async function grantAccess(courseId: string, emails: string[]) {
  let added = 0;
  for (const email of emails) {
    const r = await database().prepare('INSERT IGNORE INTO course_access (id,course_id,email,created_at) VALUES (?,?,?,?)').bind(randomUUID(), courseId, normalizeEmail(email), Date.now()).run();
    added += r.meta.changes;
  }
  return added;
}
export async function revokeAccess(id: string) { return (await database().prepare('DELETE FROM course_access WHERE id=?').bind(id).run()).meta.changes > 0; }
export async function revokeAllAccess(courseId: string) { return (await database().prepare('DELETE FROM course_access WHERE course_id=?').bind(courseId).run()).meta.changes; }

export function parseEmails(text: string) {
  return [...new Set(text.split(/[\s,;]+/).map(normalizeEmail).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 254))];
}
