/** POST { token } → { url } that opens Google Wallet ready to save the customer's card. */
import { admin, cors, fail, json } from '../_shared/http.ts';
import { cardByToken } from '../_shared/card.ts';
import { saveUrl } from '../_shared/google.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const body = await req.json().catch(() => ({}));
  const card = await cardByToken(String(body?.token ?? ''));
  if (!card) return fail('Card not found', 404);
  try {
    const origin = req.headers.get('origin') ?? 'https://tm-platform.vercel.app';
    const url = await saveUrl(card, origin);
    await admin().from('passes').update({ google_saved_at: new Date().toISOString() }).eq('id', card.passId).is('google_saved_at', null);
    return json({ url });
  } catch (e) {
    const m = (e as Error).message;
    return fail(m.includes('set up') ? 'Google Wallet is being switched on for this business — show this screen at the till for now.' : 'Couldn’t make your Google Wallet card just now.', 503);
  }
});
