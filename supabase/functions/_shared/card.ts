/** Everything needed to draw one customer's wallet card, from the database. */
import { admin } from './http.ts';

export interface Field {
  label: string;
  value: string;
}
export interface CardRow {
  passId: string;
  serial: string;
  authToken: string;
  balance: number;
  updatedAt: string;
  customerName: string;
  business: { id: string; name: string; slug: string; logo_url: string | null; brand: Record<string, string> };
  program: { type: 'stamps' | 'points'; goal: number; reward: string };
  design: {
    colours?: { bg?: string; text?: string; label?: string };
    logoUrl?: string | null;
    logoText?: string;
    header?: Field;
    primary?: Field[];
    footer?: Field;
    backFields?: Field[];
    actions?: { type: string; url: string }[];
    barcode?: 'qr' | 'code128';
  };
  version: number;
  art: { art: string; hero: string } | null;
}

export function stepFor(p: CardRow['program'], balance: number): number {
  if (p.type === 'stamps' && p.goal <= 20) return Math.min(balance, p.goal);
  return Math.floor(Math.min(1, balance / Math.max(1, p.goal)) * 20);
}

export function fill(text: string, c: CardRow): string {
  const left = Math.max(0, c.program.goal - c.balance);
  const unit = (n: number) => (c.program.type === 'points' ? (n === 1 ? 'point' : 'points') : n === 1 ? 'stamp' : 'stamps');
  return (text ?? '')
    .replace(/\{reward\}/gi, c.program.reward)
    .replace(/\{goal\}/gi, String(c.program.goal))
    .replace(/\{left\}/gi, `${left} ${unit(left)}`)
    .replace(/\{balance\}/gi, String(c.balance))
    .replace(/\{name\}/gi, c.customerName)
    .replace(/\{shop\}/gi, c.business.name);
}

async function load(where: { col: 'auth_token' | 'serial'; val: string }): Promise<CardRow | null> {
  const db = admin();
  const { data: p } = await db
    .from('passes')
    .select('id, serial, auth_token, balance, updated_at, business_id, customers(name), businesses(id, name, slug, logo_url, brand)')
    .eq(where.col, where.val)
    .maybeSingle();
  if (!p) return null;
  const [{ data: prog }, { data: des }] = await Promise.all([
    db.from('programs').select('type, goal, reward').eq('business_id', p.business_id).maybeSingle(),
    db.from('card_designs').select('published, version, artwork_urls').eq('business_id', p.business_id).maybeSingle(),
  ]);
  if (!prog) return null;
  // deno-lint-ignore no-explicit-any
  const row: any = p;
  const arts = Array.isArray(des?.artwork_urls) ? des!.artwork_urls : [];
  const card: CardRow = {
    passId: row.id,
    serial: row.serial,
    authToken: row.auth_token,
    balance: row.balance,
    updatedAt: row.updated_at,
    customerName: row.customers?.name ?? '',
    business: row.businesses,
    program: prog,
    design: (des?.published ?? {}) as CardRow['design'],
    version: des?.version ?? 0,
    art: null,
  };
  card.art = arts[stepFor(card.program, card.balance)] ?? arts[0] ?? null;
  return card;
}

export const cardByToken = (t: string) => (t && t.length >= 32 ? load({ col: 'auth_token', val: t }) : Promise.resolve(null));
export const cardBySerial = (s: string) => (s ? load({ col: 'serial', val: s }) : Promise.resolve(null));

export function rgb(hex: string | undefined, fallback: string): string {
  const h = /^#[0-9a-f]{6}$/i.test(hex ?? '') ? hex! : fallback;
  const n = parseInt(h.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

export async function fetchBytes(url: string | null | undefined): Promise<Uint8Array | null> {
  if (!url) return null;
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    return new Uint8Array(await r.arrayBuffer());
  } catch {
    return null;
  }
}
