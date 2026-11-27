/** Google Wallet: "save" links and updates for Generic passes, signed with a service account. */
import { SignJWT, importPKCS8 } from 'npm:jose@5.9.6';
import { fill, type CardRow } from './card.ts';

interface Sa {
  client_email: string;
  private_key: string;
}

export function googleCreds(): { issuerId: string; sa: Sa } | null {
  const issuerId = Deno.env.get('GOOGLE_WALLET_ISSUER_ID') ?? '';
  const raw = Deno.env.get('GOOGLE_WALLET_SA_JSON') ?? '';
  if (!issuerId || !raw) return null;
  try {
    const sa = JSON.parse(raw) as Sa;
    return sa.client_email && sa.private_key ? { issuerId, sa } : null;
  } catch {
    return null;
  }
}

const ids = (issuerId: string, c: CardRow) => ({
  classId: `${issuerId}.biz_${c.business.id.replace(/-/g, '')}`,
  objectId: `${issuerId}.pass_${c.serial}`,
});

const lang = (value: string) => ({ defaultValue: { language: 'en-GB', value } });

export function googleClass(issuerId: string, c: CardRow) {
  return { id: ids(issuerId, c).classId };
}

export function googleObject(issuerId: string, c: CardRow) {
  const d = c.design;
  const balLabel = (d.header?.label ?? (c.program.type === 'points' ? 'POINTS' : 'STAMPS')).toLowerCase();
  const logo = d.logoUrl ?? c.business.logo_url;
  return {
    id: ids(issuerId, c).objectId,
    classId: ids(issuerId, c).classId,
    state: 'ACTIVE',
    cardTitle: lang(c.business.name),
    header: lang(fill(d.primary?.[0]?.value ?? '{name}', c) || c.customerName),
    subheader: lang(`${balLabel.charAt(0).toUpperCase()}${balLabel.slice(1)}: ${c.balance} / ${c.program.goal}`),
    hexBackgroundColor: /^#[0-9a-f]{6}$/i.test(d.colours?.bg ?? '') ? d.colours!.bg : '#1E2A78',
    ...(logo ? { logo: { sourceUri: { uri: logo } } } : {}),
    ...(c.art?.hero ? { heroImage: { sourceUri: { uri: c.art.hero } } } : {}),
    barcode: { type: d.barcode === 'code128' ? 'CODE_128' : 'QR_CODE', value: c.serial },
    textModulesData: [
      { id: 'balance', header: balLabel.toUpperCase(), body: `${c.balance} / ${c.program.goal}` },
      { id: 'reward', header: 'NEXT REWARD', body: c.program.reward },
      ...(d.backFields ?? []).filter((f) => f.label && f.value).slice(0, 6).map((f, i) => ({ id: `b${i}`, header: f.label, body: fill(f.value, c) })),
    ],
    linksModuleData: { uris: (d.actions ?? []).filter((a) => /^https:\/\//.test(a.url)).map((a, i) => ({ id: `a${i}`, uri: a.url, description: a.type === 'membershipBenefits' ? 'Rewards & offers' : 'Membership' })) },
  };
}

async function key(sa: Sa) {
  return importPKCS8(sa.private_key, 'RS256');
}

/** The link that opens Google Wallet with "Save" on this card. */
export async function saveUrl(c: CardRow, origin: string): Promise<string> {
  const g = googleCreds();
  if (!g) throw new Error('Google Wallet is still being set up');
  const jwt = await new SignJWT({
    iss: g.sa.client_email,
    aud: 'google',
    typ: 'savetowallet',
    origins: [origin],
    payload: { genericClasses: [googleClass(g.issuerId, c)], genericObjects: [googleObject(g.issuerId, c)] },
  })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuedAt()
    .sign(await key(g.sa));
  return `https://pay.google.com/gp/v/save/${jwt}`;
}

let cached: { token: string; until: number } | null = null;
async function accessToken(sa: Sa): Promise<string> {
  if (cached && cached.until > Date.now() + 60_000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/wallet_object.issuer' })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(sa.client_email)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(await key(sa));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error_description ?? 'Google sign-in failed');
  cached = { token: j.access_token, until: Date.now() + (j.expires_in ?? 3600) * 1000 };
  return cached.token;
}

/** Updates a saved Google card. Returns false when the customer hasn't saved it (nothing to update). */
export async function updateGoogle(c: CardRow): Promise<boolean> {
  const g = googleCreds();
  if (!g) return false;
  const obj = googleObject(g.issuerId, c);
  const r = await fetch(`https://walletobjects.googleapis.com/walletobjects/v1/genericObject/${encodeURIComponent(obj.id)}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${await accessToken(g.sa)}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(obj),
  });
  return r.ok;
}
