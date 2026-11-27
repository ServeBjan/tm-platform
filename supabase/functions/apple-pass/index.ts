/** GET ?t=<card token> → the customer's Apple Wallet pass (.pkpass). Opening it on an iPhone adds it to Wallet. */
import { cors, fail } from '../_shared/http.ts';
import { cardByToken } from '../_shared/card.ts';
import { makePass } from '../_shared/apple.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const token = new URL(req.url).searchParams.get('t') ?? '';
  const card = await cardByToken(token);
  if (!card) return fail('Card not found', 404);
  try {
    const bytes = await makePass(card);
    return new Response(bytes as BodyInit, {
      headers: {
        ...cors,
        'Content-Type': 'application/vnd.apple.pkpass',
        'Content-Disposition': `attachment; filename="${card.business.slug}.pkpass"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    const msg = (e as Error).message;
    // Friendly page for people tapping the button before Apple Wallet is switched on.
    return new Response(
      `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:system-ui;padding:32px;text-align:center"><h2>Almost there</h2><p>${msg.includes('set up') ? 'Apple Wallet cards are being switched on for this business.' : 'We couldn’t make your card just now.'} Show your card page at the till for now.</p><p><a href="javascript:history.back()">Go back</a></p></body>`,
      { status: 503, headers: { ...cors, 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }
});
