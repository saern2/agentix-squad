import QRCode from 'qrcode';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/data';
import { noStore, readJson } from '@/lib/request';
import { allowLoginAttempt } from '@/lib/database';
import { verifyPassword } from '@/lib/admin-session';
import { checkMfa, confirmMfa, disableMfa, mfaStatus, startMfa } from '@/lib/mfa';
import { audit } from '@/lib/audit';

export const runtime = 'nodejs';
const denied = () => Response.json({ error: 'Administrator access required.' }, { status: 403 });
const unavailable = (error: unknown) => { console.error('Two-step sign-in change failed', error); return Response.json({ error: 'That did not work just now. Please try again.' }, { status: 503 }); };

export async function GET() {
  if (!await isAdmin()) return denied();
  try { return Response.json(await mfaStatus(), noStore); } catch (error) { return unavailable(error); }
}
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start'), password: z.string().max(256) }),
  z.object({ action: z.literal('confirm'), code: z.string().trim().max(40) }),
  z.object({ action: z.literal('disable'), password: z.string().max(256), code: z.string().trim().max(40) }),
]);
export async function POST(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return denied();
  const body = await readJson(request, 2000);
  if (body.response) return body.response;
  const parsed = schema.safeParse(body.data);
  if (!parsed.success) return Response.json({ error: 'Please check the values and try again.' }, { status: 400 });
  const d = parsed.data;
  try {
    if (!await allowLoginAttempt(Date.now(), 'admin-mfa')) return Response.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429 });
    // An open admin screen alone must not be enough to change how sign-in works.
    if (d.action !== 'confirm' && !await verifyPassword(process.env.ADMIN_EMAIL || '', d.password)) return Response.json({ error: 'The password is incorrect.' }, { status: 401 });
    if (d.action === 'start') {
      const secret = await startMfa();
      if (!secret) return Response.json({ error: 'Two-step sign-in is already on.' }, { status: 409 });
      const uri = `otpauth://totp/${encodeURIComponent(`Agentix Squad:${process.env.ADMIN_EMAIL}`)}?secret=${secret}&issuer=Agentix%20Squad`;
      return Response.json({ secret, uri, qr: await QRCode.toDataURL(uri, { margin: 2, width: 220 }) }, noStore);
    }
    if (d.action === 'confirm') {
      const recovery = await confirmMfa(d.code.replace(/\s/g, ''));
      if (!recovery) return Response.json({ error: 'That code did not match. Wait for the next one and try again.' }, { status: 400 });
      await audit('admin.two_step_on');
      return Response.json({ recovery }, noStore);
    }
    if (!await checkMfa(d.code)) return Response.json({ error: 'That code did not match. Wait for the next one and try again.' }, { status: 400 });
    await disableMfa(); await audit('admin.two_step_off');
    return Response.json({ ok: true }, noStore);
  } catch (error) { return unavailable(error); }
}
