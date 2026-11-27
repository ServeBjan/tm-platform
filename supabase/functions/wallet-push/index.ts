/**
 * POST { business_id, serial } → updates that customer's card on their phone.
 * POST { business_id, all: true } → after a new design is published, updates every card.
 * Apple: a push to each registered phone, which then fetches the new card from apple-ws.
 * Google: the saved card is updated directly.
 */
import { admin, cors, fail, isMember, json, userFrom } from '../_shared/http.ts';
import { cardBySerial } from '../_shared/card.ts';
import { appleCreds } from '../_shared/pkpass.ts';
import { updateGoogle } from '../_shared/google.ts';

let client: Deno.HttpClient | null = null;
function apnsClient(): Deno.HttpClient | null {
  const c = appleCreds();
  if (!c) return null;
  if (!client) {
    // deno-lint-ignore no-explicit-any
    client = (Deno as any).createHttpClient({ cert: c.certPem, key: c.keyPem, http2: true, http1: false });
  }
  return client;
}

async function pushApple(serials: string[]): Promise<{ sent: number; failed: number; error?: string }> {
  const c = appleCreds();
  if (!c || !serials.length) return { sent: 0, failed: 0 };
  const { data: regs } = await admin().from('apple_registrations').select('push_token, serial, device_id').in('serial', serials);
  let sent = 0;
  let failed = 0;
  let error: string | undefined;
  let http: Deno.HttpClient | null = null;
  try {
    http = apnsClient();
  } catch (e) {
    return { sent: 0, failed: regs?.length ?? 0, error: `APNs client: ${(e as Error).message}` };
  }
  for (const r of regs ?? []) {
    try {
      const res = await fetch(`https://api.push.apple.com/3/device/${r.push_token}`, {
        method: 'POST',
        headers: { 'apns-topic': c.passTypeId, 'apns-push-type': 'background', 'apns-priority': '5', 'Content-Type': 'application/json' },
        body: '{}',
        // deno-lint-ignore no-explicit-any
        ...(http ? { client: http } : {}),
      } as any);
      if (res.ok) sent += 1;
      else {
        failed += 1;
        if (res.status === 410) await admin().from('apple_registrations').delete().eq('device_id', r.device_id).eq('serial', r.serial);
        error = `APNs ${res.status}`;
      }
    } catch (e) {
      failed += 1;
      error = (e as Error).message;
    }
  }
  return { sent, failed, error };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const user = await userFrom(req);
  if (!user) return fail('Please sign in', 401);
  const body = await req.json().catch(() => ({}));
  const bid = String(body?.business_id ?? '');
  if (!bid || !(await isMember(user.id, bid))) return fail('Not allowed', 403);
  const db = admin();

  let serials: string[] = [];
  if (body?.all) {
    if (!(await isMember(user.id, bid, ['owner', 'manager']))) return fail('Not allowed', 403);
    // Mark every card as changed so phones fetch the new design.
    await db.from('passes').update({ updated_at: new Date().toISOString() }).eq('business_id', bid);
    const { data } = await db.from('passes').select('serial').eq('business_id', bid).or('apple_added_at.not.is.null,google_saved_at.not.is.null').limit(5000);
    serials = (data ?? []).map((p) => p.serial);
  } else if (body?.serial) {
    const { data } = await db.from('passes').select('serial').eq('business_id', bid).eq('serial', String(body.serial)).maybeSingle();
    if (data) serials = [data.serial];
  }

  const apple = await pushApple(serials);
  let google = 0;
  for (const s of serials.slice(0, 500)) {
    const card = await cardBySerial(s);
    if (card && (await updateGoogle(card).catch(() => false))) google += 1;
  }
  return json({ cards: serials.length, apple, google });
});
