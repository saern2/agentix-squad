import { sameOrigin } from '@/lib/data';
import { readJson } from '@/lib/request';
import { eventNames, serverOnly, type EventName } from '@/lib/events';
import { count } from '@/lib/count';

export const runtime = 'nodejs';
/** `detail` is a step, pathway, field or page name. Anything else is refused, so no answer can end up here. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const body = await readJson(request, 300);
  if (body.response) return body.response;
  const { name, detail = '' } = (body.data ?? {}) as { name?: unknown; detail?: unknown };
  if (!eventNames.includes(name as EventName) || serverOnly.includes(name as EventName) || typeof detail !== 'string' || !/^[a-zA-Z0-9_:/-]{0,48}$/.test(detail)) return new Response(null, { status: 400 });
  await count(name as EventName, detail);
  return new Response(null, { status: 204 });
}
