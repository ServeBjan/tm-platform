/** Turns a customer's card into an Apple Wallet pass (iOS 27 poster + classic fallback). */
import { DEFAULT_ICON_B64 } from './icon.ts';
import { appleCreds, buildPkpass } from './pkpass.ts';
import { fetchBytes, fill, rgb, type CardRow } from './card.ts';

const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export function webServiceUrl(): string {
  return `${Deno.env.get('SUPABASE_URL')}/functions/v1/apple-ws`;
}

export async function makePass(c: CardRow): Promise<Uint8Array> {
  const creds = appleCreds();
  if (!creds) throw new Error('Apple Wallet is still being set up');
  const d = c.design;
  const header = { key: 'balance', label: (d.header?.label ?? (c.program.type === 'points' ? 'POINTS' : 'STAMPS')).slice(0, 18), value: fill(d.header?.value ?? '{balance}', c), changeMessage: `You now have %@` };
  const primary = (d.primary?.length ? d.primary : [{ label: '', value: '{name}' }]).slice(0, 2).map((f, i) => ({ key: `p${i}`, ...(f.label ? { label: f.label } : {}), value: fill(f.value, c) }));
  const footerText = fill(d.footer?.value ?? 'Next: {reward}', c);
  const footer = footerText ? [{ key: 'footer', ...(d.footer?.label ? { label: d.footer.label } : {}), value: footerText }] : [];
  const back = (d.backFields ?? []).filter((f) => f.label || f.value).map((f, i) => ({ key: `b${i}`, label: f.label || ' ', value: fill(f.value, c) }));
  back.push({ key: 'member', label: 'Card number', value: c.serial });
  const actions = (d.actions ?? []).filter((a) => /^https:\/\//.test(a.url)).slice(0, 2).map((a, i) => ({ identifier: `action-${i}`, type: a.type, url: a.url }));

  const pass = {
    formatVersion: 1,
    passTypeIdentifier: creds.passTypeId,
    teamIdentifier: creds.teamId,
    serialNumber: c.serial,
    authenticationToken: c.authToken,
    webServiceURL: webServiceUrl(),
    organizationName: c.business.name,
    description: `${c.business.name} loyalty card`,
    ...(d.logoUrl ? {} : { logoText: d.logoText || c.business.name }),
    backgroundColor: rgb(d.colours?.bg, '#1E2A78'),
    foregroundColor: rgb(d.colours?.text, '#FFFFFF'),
    labelColor: rgb(d.colours?.label, '#FFB703'),
    barcodes: [{ format: d.barcode === 'code128' ? 'PKBarcodeFormatCode128' : 'PKBarcodeFormatQR', message: c.serial, messageEncoding: 'iso-8859-1' }],
    // iOS 27 and later: the full-picture poster card.
    posterGeneric: { headerFields: [header], primaryFields: primary, footerFields: footer, backFields: back },
    // iOS 26 and earlier: the classic card.
    generic: {
      headerFields: [header],
      primaryFields: primary.slice(0, 1),
      secondaryFields: [{ key: 'reward', label: 'NEXT REWARD', value: c.program.reward }],
      auxiliaryFields: primary.slice(1),
      backFields: back,
    },
    ...(actions.length ? { featuredActions: actions } : {}),
  };

  const [logo, art] = await Promise.all([fetchBytes(d.logoUrl ?? c.business.logo_url), fetchBytes(c.art?.art)]);
  const icon = logo ?? b64(DEFAULT_ICON_B64);
  const files: Record<string, Uint8Array> = { 'icon.png': icon, 'icon@2x.png': icon, 'icon@3x.png': icon };
  if (logo) {
    files['logo.png'] = logo;
    files['logo@2x.png'] = logo;
    files['primaryLogo.png'] = logo;
    files['primaryLogo@3x.png'] = logo;
  }
  if (art) {
    files['artwork.png'] = art;
    files['artwork@2x.png'] = art;
    files['artwork@3x.png'] = art;
    files['thumbnail.png'] = art;
    files['thumbnail@2x.png'] = art;
  }
  return buildPkpass(pass, files, creds);
}
