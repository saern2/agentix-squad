import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/data';
import { readJson, noStore } from '@/lib/request';
import { audit } from '@/lib/audit';
import { courseById, createCourse, deleteCourse, listAccess, listCourses, updateCourse } from '@/lib/members';

export const runtime = 'nodejs';
const denied = () => Response.json({ error: 'Administrator access required.' }, { status: 403 });
const driveUrl = z.string().trim().url().max(600).refine((u) => /^https:\/\/(drive|docs)\.google\.com\//.test(u), 'Paste a Google Drive link (https://drive.google.com/…).');
const courseSchema = z.object({
  title: z.string().trim().min(2, 'Give the course a title.').max(160),
  description: z.string().trim().max(400).default(''),
  thumbnail_url: z.string().trim().max(600).refine((u) => u === '' || u.startsWith('/api/media/') || /^https?:\/\//.test(u), 'Thumbnail must be an image URL.').default(''),
  drive_url: driveUrl,
  sort_order: z.number().int().min(0).max(9999).default(0),
  is_published: z.boolean().default(true),
});

export async function GET() {
  if (!await isAdmin()) return denied();
  try {
    const [courses, access] = await Promise.all([listCourses(false), listAccess()]);
    return Response.json({ courses: courses.map((c) => ({ ...c, access: access.filter((a) => a.course_id === c.id) })) }, noStore);
  } catch (error) { console.error(error); return Response.json({ error: 'Courses are temporarily unavailable.' }, { status: 503 }); }
}

export async function POST(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return denied();
  const body = await readJson(request);
  if (body.response) return body.response;
  const parsed = courseSchema.safeParse(body.data);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message || 'Please check the course details.' }, { status: 400 });
  try {
    const id = await createCourse({ ...parsed.data, is_published: parsed.data.is_published ? 1 : 0 });
    await audit('course.added', id, parsed.data.title);
    return Response.json({ id }, { status: 201, ...noStore });
  } catch (error) { console.error(error); return Response.json({ error: 'The course could not be saved. Please retry.' }, { status: 503 }); }
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return denied();
  const body = await readJson(request);
  if (body.response) return body.response;
  const parsed = courseSchema.extend({ id: z.string().uuid() }).safeParse(body.data);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message || 'Please check the course details.' }, { status: 400 });
  const { id, ...course } = parsed.data;
  try {
    if (!await courseById(id)) return Response.json({ error: 'Course not found.' }, { status: 404 });
    await updateCourse(id, { ...course, is_published: course.is_published ? 1 : 0 });
    await audit('course.edited', id, course.title);
    return Response.json({ ok: true }, noStore);
  } catch (error) { console.error(error); return Response.json({ error: 'The course could not be saved. Please retry.' }, { status: 503 }); }
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return denied();
  const body = await readJson(request);
  if (body.response) return body.response;
  const parsed = z.object({ id: z.string().uuid() }).safeParse(body.data);
  if (!parsed.success) return Response.json({ error: 'Invalid course.' }, { status: 400 });
  try {
    if (!await deleteCourse(parsed.data.id)) return Response.json({ error: 'Course not found.' }, { status: 404 });
    await audit('course.deleted', parsed.data.id);
    return Response.json({ ok: true }, noStore);
  } catch (error) { console.error(error); return Response.json({ error: 'The course could not be deleted. Please retry.' }, { status: 503 }); }
}
