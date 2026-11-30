import { supabase } from './supabase';
import type { CardDesign, Program } from './pass';

// The generated types aren't set up yet, so the client is used untyped here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export interface Business {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  brand: { primary?: string; secondary?: string; photos?: string[] };
  website: string | null;
  role: 'owner' | 'manager' | 'staff';
}

function err(e: { message?: string } | null): Error {
  const m = e?.message || 'Something went wrong';
  if (/does not exist|PGRST20[25]|schema cache/i.test(m)) return new Error('The database is still being set up — try again in a minute.');
  return new Error(m);
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw err(error);
  return data as T;
}

export const api = {
  async myBusinesses(): Promise<Business[]> {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return [];
    const { data, error } = await db
      .from('business_members')
      .select('role, businesses(id, name, slug, logo_url, brand, website)')
      .eq('user_id', u.user.id)
      .order('created_at', { ascending: true });
    if (error) throw err(error);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data ?? []).filter((r: any) => r.businesses).map((r: any) => ({ ...r.businesses, role: r.role }));
  },
  createBusiness: (a: { name: string; slug: string; logo: string | null; brand: Record<string, unknown>; website: string | null; program: Program; design: CardDesign }) =>
    rpc<{ id: string; slug: string }>('create_business', {
      p_name: a.name,
      p_slug: a.slug,
      p_logo: a.logo,
      p_brand: a.brand,
      p_website: a.website,
      p_program: a.program,
      p_design: a.design,
    }),
  async program(businessId: string): Promise<(Program & { active: boolean }) | null> {
    const { data, error } = await db.from('programs').select('type, goal, reward, active').eq('business_id', businessId).maybeSingle();
    if (error) throw err(error);
    return data;
  },
  async saveProgram(businessId: string, p: Partial<Program> & { active?: boolean }) {
    const { error } = await db.from('programs').update({ ...p, updated_at: new Date().toISOString() }).eq('business_id', businessId);
    if (error) throw err(error);
  },
  async design(businessId: string): Promise<{ draft: unknown; published: unknown; version: number; published_at: string | null; artwork_url: string | null; artwork_urls: unknown[] } | null> {
    const { data, error } = await db.from('card_designs').select('draft, published, version, published_at, artwork_url, artwork_urls').eq('business_id', businessId).maybeSingle();
    if (error) throw err(error);
    return data;
  },
  saveDesign: (businessId: string, design: CardDesign, publish: boolean, artworks?: { art: string; hero: string }[] | null) =>
    rpc<{ version: number; published_at: string | null }>('save_card_design', { p_business: businessId, p_design: design, p_publish: publish, p_artworks: artworks ?? null }),
  stats: (businessId: string) =>
    rpc<{
      members: number;
      joined_7d: number;
      in_wallet: number;
      visits_7d: number;
      rewards_30d: number;
      ready: number;
      can_text: number;
      days: { day: string; joins: number; visits: number }[];
    }>('business_stats', { p_business: businessId }),
  async customers(businessId: string, search: string) {
    let q = db
      .from('passes')
      .select('id, serial, balance, lifetime, rewards_redeemed, last_visit_at, apple_added_at, google_saved_at, created_at, customers!inner(id, name, phone, email, marketing_consent)')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
      .limit(300);
    const s = search.trim();
    if (s) q = q.or(`name.ilike.%${s.replace(/[%,()]/g, '')}%,phone.ilike.%${s.replace(/[^0-9+]/g, '')}%,email.ilike.%${s.replace(/[%,()]/g, '')}%`, { referencedTable: 'customers' });
    const { data, error } = await q;
    if (error) throw err(error);
    return (data ?? []) as {
      id: string;
      serial: string;
      balance: number;
      lifetime: number;
      rewards_redeemed: number;
      last_visit_at: string | null;
      apple_added_at: string | null;
      google_saved_at: string | null;
      created_at: string;
      customers: { id: string; name: string; phone: string | null; email: string | null; marketing_consent: boolean };
    }[];
  },
  findPass: (businessId: string, code: string) =>
    rpc<{
      pass_id: string;
      serial: string;
      balance: number;
      lifetime: number;
      rewards_redeemed: number;
      last_visit_at: string | null;
      customer: { id: string; name: string; phone: string | null; email: string | null };
    } | null>('find_pass', { p_business: businessId, p_code: code }),
  applyToPass: (passId: string, kind: 'add' | 'redeem' | 'adjust', amount = 1, note?: string) =>
    rpc<{ balance: number; goal: number; reward_ready: boolean; serial: string }>('apply_to_pass', { p_pass: passId, p_kind: kind, p_amount: amount, p_note: note ?? null }),
  publicBusiness: (slug: string) =>
    rpc<{
      name: string;
      slug: string;
      logo_url: string | null;
      brand: Business['brand'];
      program: Program & { active: boolean };
      design: unknown;
      artwork_url: string | null;
    } | null>('public_business', { p_slug: slug }),
  publicJoin: (slug: string, name: string, phone: string, email: string, consent: boolean) =>
    rpc<{ token: string }>('public_join', { p_slug: slug, p_name: name, p_phone: phone || null, p_email: email || null, p_consent: consent }),
  publicCard: (token: string) =>
    rpc<{
      serial: string;
      balance: number;
      name: string;
      business: { name: string; slug: string; logo_url: string | null; brand: Business['brand'] };
      program: Program;
      design: unknown;
    } | null>('public_card', { p_token: token }),
  async upload(path: string, file: Blob, type: string): Promise<string> {
    const { error } = await supabase.storage.from('brand').upload(path, file, { contentType: type, upsert: true, cacheControl: '31536000' });
    if (error) throw err(error);
    return supabase.storage.from('brand').getPublicUrl(path).data.publicUrl;
  },
};
