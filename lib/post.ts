/** Browser helper: posts JSON and turns any failure into a message a person can read. */
export type Reply<T> = { ok: true; data: T } | { ok: false; error: string; data: Record<string, unknown> };
export async function post<T = Record<string, unknown>>(url: string, body: unknown): Promise<Reply<T>> {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    return r.ok ? { ok: true, data } : { ok: false, data, error: data.error || 'Something went wrong. Please try again.' };
  } catch { return { ok: false, data: {}, error: 'We could not reach the site. Check your connection and try again.' }; }
}
