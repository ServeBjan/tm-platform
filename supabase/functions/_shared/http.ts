import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

export const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', ...extra } });

export const fail = (message: string, status = 400) => json({ error: message }, status);

export function admin(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
}

/** The signed-in user from the request, or null. */
export async function userFrom(req: Request): Promise<{ id: string; email?: string } | null> {
  const auth = req.headers.get('Authorization') ?? '';
  const token = auth.replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data } = await admin().auth.getUser(token);
  return data.user ? { id: data.user.id, email: data.user.email ?? undefined } : null;
}

/** True when the user is on the business's team (optionally with one of the roles). */
export async function isMember(userId: string, businessId: string, roles?: string[]): Promise<boolean> {
  let q = admin().from('business_members').select('role').eq('business_id', businessId).eq('user_id', userId);
  if (roles?.length) q = q.in('role', roles);
  const { data } = await q.maybeSingle();
  return Boolean(data);
}
