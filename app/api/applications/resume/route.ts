import { sameOrigin } from '@/lib/data';
import { clean } from '@/lib/application';
import { noStore, readJson } from '@/lib/request';
import { readLink } from '@/lib/links';

export const runtime = 'nodejs';
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  const body = await readJson(request, 1000);
  if (body.response) return body.response;
  try {
    const link = await readLink((body.data as { token?: unknown } | null)?.token);
    if (link?.kind !== 'draft' || !link.data) return Response.json({ error: 'This link has expired or is incomplete. You can start again below.' }, { status: 404 });
    return Response.json({ answers: clean(JSON.parse(link.data)) }, noStore);
  } catch (error) { console.error('Draft could not be opened', error); return Response.json({ error: 'We could not open your saved answers just now. Try the link again in a moment.' }, { status: 503 }); }
}
