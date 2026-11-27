/**
 * Apple Wallet web service (Apple calls this, not people):
 *   POST   v1/devices/{device}/registrations/{passType}/{serial}   register a phone for updates
 *   GET    v1/devices/{device}/registrations/{passType}             which of its cards changed
 *   DELETE v1/devices/{device}/registrations/{passType}/{serial}   card removed from Wallet
 *   GET    v1/passes/{passType}/{serial}                            the latest version of a card
 *   POST   v1/log                                                   Apple's error log
 * Deploy with --no-verify-jwt (Apple sends "ApplePass <token>", not a Supabase login).
 */
import { admin } from '../_shared/http.ts';
import { cardBySerial } from '../_shared/card.ts';
import { makePass } from '../_shared/apple.ts';
import { appleCreds } from '../_shared/pkpass.ts';

const ok = (status = 200, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: body === undefined ? {} : { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^.*?\/apple-ws/, '');
  const parts = path.split('/').filter(Boolean); // ['v1', ...]
  const creds = appleCreds();
  if (!creds || parts[0] !== 'v1') return ok(404);
  const db = admin();
  const token = (req.headers.get('Authorization') ?? '').replace(/^ApplePass\s+/i, '');

  if (parts[1] === 'log' && req.method === 'POST') {
    try {
      console.log('apple-wallet-log', JSON.stringify(await req.json()));
    } catch {
      /* ignore */
    }
    return ok(200);
  }

  if (parts[1] === 'devices' && parts[3] === 'registrations' && parts[4] === creds.passTypeId) {
    const device = parts[2];
    const serial = parts[5];
    if (serial) {
      const { data: pass } = await db.from('passes').select('id, auth_token').eq('serial', serial).maybeSingle();
      if (!pass || pass.auth_token !== token) return ok(401);
      if (req.method === 'POST') {
        const body = await req.json().catch(() => ({}));
        const pushToken = String(body?.pushToken ?? '');
        if (!pushToken) return ok(400);
        const { data: existing } = await db.from('apple_registrations').select('device_id').eq('device_id', device).eq('serial', serial).maybeSingle();
        await db.from('apple_registrations').upsert({ device_id: device, push_token: pushToken, serial }, { onConflict: 'device_id,serial' });
        await db.from('passes').update({ apple_added_at: new Date().toISOString() }).eq('id', pass.id).is('apple_added_at', null);
        return ok(existing ? 200 : 201);
      }
      if (req.method === 'DELETE') {
        await db.from('apple_registrations').delete().eq('device_id', device).eq('serial', serial);
        return ok(200);
      }
      return ok(405);
    }
    if (req.method === 'GET') {
      const since = Number(url.searchParams.get('passesUpdatedSince') ?? '0');
      const { data: regs } = await db.from('apple_registrations').select('serial').eq('device_id', device);
      const serials = (regs ?? []).map((r) => r.serial);
      if (!serials.length) return ok(204);
      const { data: passes } = await db.from('passes').select('serial, updated_at').in('serial', serials);
      const changed = (passes ?? []).filter((p) => !since || Math.floor(new Date(p.updated_at).getTime() / 1000) > since);
      if (!changed.length) return ok(204);
      const last = Math.max(...changed.map((p) => Math.floor(new Date(p.updated_at).getTime() / 1000)));
      return ok(200, { serialNumbers: changed.map((p) => p.serial), lastUpdated: String(last) });
    }
    return ok(405);
  }

  if (parts[1] === 'passes' && parts[2] === creds.passTypeId && parts[3] && req.method === 'GET') {
    const card = await cardBySerial(parts[3]);
    if (!card || card.authToken !== token) return ok(401);
    const modified = new Date(card.updatedAt);
    const since = req.headers.get('If-Modified-Since');
    if (since && new Date(since).getTime() >= Math.floor(modified.getTime() / 1000) * 1000) return ok(304);
    const bytes = await makePass(card);
    return new Response(bytes as BodyInit, { headers: { 'Content-Type': 'application/vnd.apple.pkpass', 'Last-Modified': modified.toUTCString() } });
  }

  return ok(404);
});
