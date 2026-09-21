/** Read a JSON body with a hard size limit. Returns { data } or { response } to send back. */
export async function readJson(request: Request, max = 8192): Promise<{ data: unknown; response?: undefined } | { data?: undefined; response: Response }> {
  if (Number(request.headers.get('content-length')) > max) return { response: Response.json({ error: 'Request too large.' }, { status: 413 }) };
  const raw = await request.text();
  if (raw.length > max) return { response: Response.json({ error: 'Request too large.' }, { status: 413 }) };
  try { return { data: JSON.parse(raw) }; } catch { return { response: Response.json({ error: 'Invalid request.' }, { status: 400 }) }; }
}
export const noStore = { headers: { 'Cache-Control': 'no-store' } };
