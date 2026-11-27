/** Is Apple / Google Wallet switched on yet? (Only says yes/no, never shows secrets.) */
import { cors, json } from '../_shared/http.ts';
import { appleCreds } from '../_shared/pkpass.ts';
import { googleCreds } from '../_shared/google.ts';

Deno.serve((req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  return json({ apple: Boolean(appleCreds()), google: Boolean(googleCreds()) });
});
