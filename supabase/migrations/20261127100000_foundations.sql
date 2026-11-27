-- TM Loyalty — foundations (27 Nov 2026)
-- Run by hand in the Supabase SQL editor of the "TM Platform" project. Safe to run more than once.
--
-- Businesses and their team, one loyalty programme each, the wallet card design, customers,
-- one wallet pass per customer, every stamp/point/redeem, and Apple Wallet device registrations.
-- The app talks to the database through RLS-protected tables and a few checked functions.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ─────────────────────────────── tables ───────────────────────────────

CREATE TABLE IF NOT EXISTS public.businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,59}$'),
  logo_url text,
  brand jsonb NOT NULL DEFAULT '{}'::jsonb,
  website text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.business_members (
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'staff' CHECK (role IN ('owner', 'manager', 'staff')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (business_id, user_id)
);
CREATE INDEX IF NOT EXISTS business_members_user_idx ON public.business_members (user_id);

CREATE TABLE IF NOT EXISTS public.programs (
  business_id uuid PRIMARY KEY REFERENCES public.businesses(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'stamps' CHECK (type IN ('stamps', 'points')),
  goal integer NOT NULL DEFAULT 8 CHECK (goal BETWEEN 1 AND 100000),
  reward text NOT NULL DEFAULT 'a free treat' CHECK (char_length(reward) BETWEEN 1 AND 60),
  active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.card_designs (
  business_id uuid PRIMARY KEY REFERENCES public.businesses(id) ON DELETE CASCADE,
  draft jsonb NOT NULL DEFAULT '{}'::jsonb,
  published jsonb,
  artwork_url text,
  -- One picture per step of progress (0 stamps, 1 stamp, …) so every customer's card shows their own stamps.
  artwork_urls jsonb NOT NULL DEFAULT '[]'::jsonb,
  version integer NOT NULL DEFAULT 0,
  published_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  phone text CHECK (phone IS NULL OR phone ~ '^\+?[0-9]{7,15}$'),
  email text CHECK (email IS NULL OR char_length(email) <= 200),
  marketing_consent boolean NOT NULL DEFAULT false,
  consent_at timestamptz,
  source text NOT NULL DEFAULT 'join_page',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS customers_business_phone_uq ON public.customers (business_id, phone) WHERE phone IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS customers_business_email_uq ON public.customers (business_id, lower(email)) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS customers_business_created_idx ON public.customers (business_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.passes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL UNIQUE REFERENCES public.customers(id) ON DELETE CASCADE,
  serial text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(10), 'hex'),
  auth_token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  balance integer NOT NULL DEFAULT 0 CHECK (balance >= 0),
  lifetime integer NOT NULL DEFAULT 0,
  rewards_redeemed integer NOT NULL DEFAULT 0,
  last_visit_at timestamptz,
  apple_added_at timestamptz,
  google_saved_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS passes_business_idx ON public.passes (business_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.pass_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pass_id uuid NOT NULL REFERENCES public.passes(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('join', 'stamp', 'points', 'redeem', 'adjust')),
  change integer NOT NULL DEFAULT 0,
  balance_after integer NOT NULL DEFAULT 0,
  by_user uuid,
  note text CHECK (note IS NULL OR char_length(note) <= 200),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS pass_events_business_created_idx ON public.pass_events (business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS pass_events_pass_idx ON public.pass_events (pass_id, created_at DESC);

-- Apple Wallet's web service: which devices hold which pass (service role only).
CREATE TABLE IF NOT EXISTS public.apple_registrations (
  device_id text NOT NULL,
  push_token text NOT NULL,
  serial text NOT NULL REFERENCES public.passes(serial) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (device_id, serial)
);
CREATE INDEX IF NOT EXISTS apple_registrations_serial_idx ON public.apple_registrations (serial);

GRANT ALL ON TABLE public.businesses, public.business_members, public.programs, public.card_designs,
  public.customers, public.passes, public.pass_events, public.apple_registrations
  TO anon, authenticated, service_role;
GRANT USAGE, SELECT ON SEQUENCE public.pass_events_id_seq TO authenticated, service_role;

-- ─────────────────────────────── access helper ───────────────────────────────

CREATE OR REPLACE FUNCTION public.is_member(p_business uuid, p_roles text[] DEFAULT NULL)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.business_members m
    WHERE m.business_id = p_business
      AND m.user_id = auth.uid()
      AND (p_roles IS NULL OR m.role = ANY (p_roles))
  );
$$;
REVOKE ALL ON FUNCTION public.is_member(uuid, text[]) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_member(uuid, text[]) TO authenticated, service_role;

-- ─────────────────────────────── row level security ───────────────────────────────

ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.card_designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pass_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.apple_registrations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "members read business" ON public.businesses;
CREATE POLICY "members read business" ON public.businesses FOR SELECT TO authenticated USING (public.is_member(id));
DROP POLICY IF EXISTS "managers change business" ON public.businesses;
CREATE POLICY "managers change business" ON public.businesses FOR UPDATE TO authenticated
  USING (public.is_member(id, ARRAY['owner', 'manager'])) WITH CHECK (public.is_member(id, ARRAY['owner', 'manager']));

DROP POLICY IF EXISTS "members read team" ON public.business_members;
CREATE POLICY "members read team" ON public.business_members FOR SELECT TO authenticated USING (public.is_member(business_id));

DROP POLICY IF EXISTS "members read program" ON public.programs;
CREATE POLICY "members read program" ON public.programs FOR SELECT TO authenticated USING (public.is_member(business_id));
DROP POLICY IF EXISTS "managers change program" ON public.programs;
CREATE POLICY "managers change program" ON public.programs FOR UPDATE TO authenticated
  USING (public.is_member(business_id, ARRAY['owner', 'manager'])) WITH CHECK (public.is_member(business_id, ARRAY['owner', 'manager']));

DROP POLICY IF EXISTS "members read design" ON public.card_designs;
CREATE POLICY "members read design" ON public.card_designs FOR SELECT TO authenticated USING (public.is_member(business_id));
DROP POLICY IF EXISTS "managers change design" ON public.card_designs;
CREATE POLICY "managers change design" ON public.card_designs FOR UPDATE TO authenticated
  USING (public.is_member(business_id, ARRAY['owner', 'manager'])) WITH CHECK (public.is_member(business_id, ARRAY['owner', 'manager']));

DROP POLICY IF EXISTS "members read customers" ON public.customers;
CREATE POLICY "members read customers" ON public.customers FOR SELECT TO authenticated USING (public.is_member(business_id));
DROP POLICY IF EXISTS "managers change customers" ON public.customers;
CREATE POLICY "managers change customers" ON public.customers FOR UPDATE TO authenticated
  USING (public.is_member(business_id, ARRAY['owner', 'manager'])) WITH CHECK (public.is_member(business_id, ARRAY['owner', 'manager']));

DROP POLICY IF EXISTS "members read passes" ON public.passes;
CREATE POLICY "members read passes" ON public.passes FOR SELECT TO authenticated USING (public.is_member(business_id));

DROP POLICY IF EXISTS "members read history" ON public.pass_events;
CREATE POLICY "members read history" ON public.pass_events FOR SELECT TO authenticated USING (public.is_member(business_id));
-- apple_registrations: no policies, so only the service role (edge functions) can use it.

-- ─────────────────────────────── sign-up ───────────────────────────────

-- Makes a business for the signed-in person with their programme and first card design.
CREATE OR REPLACE FUNCTION public.create_business(
  p_name text, p_slug text, p_logo text, p_brand jsonb, p_website text, p_program jsonb, p_design jsonb
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_slug text := lower(regexp_replace(coalesce(p_slug, ''), '[^a-zA-Z0-9-]', '', 'g'));
  v_try text;
  v_n int := 1;
  v_id uuid;
  v_type text := coalesce(p_program->>'type', 'stamps');
  v_goal int := greatest(1, least(100000, coalesce((p_program->>'goal')::int, 8)));
  v_reward text := left(coalesce(nullif(trim(p_program->>'reward'), ''), 'a free treat'), 60);
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Please sign in first' USING ERRCODE = '42501'; END IF;
  IF coalesce(trim(p_name), '') = '' THEN RAISE EXCEPTION 'Please add your business name'; END IF;
  IF v_type NOT IN ('stamps', 'points') THEN v_type := 'stamps'; END IF;
  IF (SELECT count(*) FROM public.business_members WHERE user_id = v_uid AND role = 'owner') >= 20 THEN
    RAISE EXCEPTION 'That is the most businesses one login can own';
  END IF;
  IF char_length(v_slug) < 2 THEN v_slug := 'shop'; END IF;
  v_slug := left(trim(both '-' from v_slug), 50);
  v_try := v_slug;
  WHILE EXISTS (SELECT 1 FROM public.businesses WHERE slug = v_try) LOOP
    v_n := v_n + 1;
    v_try := v_slug || '-' || v_n;
  END LOOP;

  INSERT INTO public.businesses (name, slug, logo_url, brand, website, created_by)
  VALUES (left(trim(p_name), 80), v_try, nullif(p_logo, ''), coalesce(p_brand, '{}'::jsonb), nullif(left(coalesce(p_website, ''), 300), ''), v_uid)
  RETURNING id INTO v_id;
  INSERT INTO public.business_members (business_id, user_id, role) VALUES (v_id, v_uid, 'owner');
  INSERT INTO public.programs (business_id, type, goal, reward) VALUES (v_id, v_type, v_goal, v_reward);
  INSERT INTO public.card_designs (business_id, draft, published, version, published_at)
  VALUES (v_id, coalesce(p_design, '{}'::jsonb), coalesce(p_design, '{}'::jsonb), 1, now());

  RETURN jsonb_build_object('id', v_id, 'slug', v_try);
END;
$$;
REVOKE ALL ON FUNCTION public.create_business(text, text, text, jsonb, text, jsonb, jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_business(text, text, text, jsonb, text, jsonb, jsonb) TO authenticated, service_role;

-- Saves (and optionally publishes) the card design. p_artworks: [{art, hero}] per progress step.
CREATE OR REPLACE FUNCTION public.save_card_design(p_business uuid, p_design jsonb, p_publish boolean, p_artworks jsonb DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_row public.card_designs;
BEGIN
  IF NOT public.is_member(p_business, ARRAY['owner', 'manager']) THEN RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501'; END IF;
  INSERT INTO public.card_designs (business_id, draft) VALUES (p_business, p_design)
  ON CONFLICT (business_id) DO UPDATE SET draft = EXCLUDED.draft, updated_at = now();
  IF p_publish THEN
    UPDATE public.card_designs
      SET published = p_design, version = version + 1, published_at = now(),
          artwork_urls = CASE WHEN jsonb_typeof(p_artworks) = 'array' AND jsonb_array_length(p_artworks) > 0 THEN p_artworks ELSE artwork_urls END,
          artwork_url = coalesce(p_artworks->0->>'art', artwork_url)
      WHERE business_id = p_business;
  END IF;
  SELECT * INTO v_row FROM public.card_designs WHERE business_id = p_business;
  RETURN jsonb_build_object('version', v_row.version, 'published_at', v_row.published_at);
END;
$$;
REVOKE ALL ON FUNCTION public.save_card_design(uuid, jsonb, boolean, jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_card_design(uuid, jsonb, boolean, jsonb) TO authenticated, service_role;

-- ─────────────────────────────── staff: find a card, add stamps, redeem ───────────────────────────────

-- Finds a customer's card from a scanned code (the pass serial) or their phone number.
CREATE OR REPLACE FUNCTION public.find_pass(p_business uuid, p_code text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code text := trim(coalesce(p_code, ''));
  v_digits text := regexp_replace(v_code, '[^0-9]', '', 'g');
  v_out jsonb;
BEGIN
  IF NOT public.is_member(p_business) THEN RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501'; END IF;
  IF v_code = '' THEN RETURN NULL; END IF;
  SELECT jsonb_build_object(
      'pass_id', p.id, 'serial', p.serial, 'balance', p.balance, 'lifetime', p.lifetime,
      'rewards_redeemed', p.rewards_redeemed, 'last_visit_at', p.last_visit_at,
      'customer', jsonb_build_object('id', c.id, 'name', c.name, 'phone', c.phone, 'email', c.email))
    INTO v_out
  FROM public.passes p JOIN public.customers c ON c.id = p.customer_id
  WHERE p.business_id = p_business
    AND (p.serial = lower(v_code)
         OR (char_length(v_digits) >= 7 AND regexp_replace(coalesce(c.phone, ''), '[^0-9]', '', 'g') LIKE '%' || right(v_digits, 10)))
  ORDER BY (p.serial = lower(v_code)) DESC
  LIMIT 1;
  RETURN v_out;
END;
$$;
REVOKE ALL ON FUNCTION public.find_pass(uuid, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.find_pass(uuid, text) TO authenticated, service_role;

-- Adds stamps/points or redeems a reward. Returns the new balance and whether a reward is ready.
CREATE OR REPLACE FUNCTION public.apply_to_pass(p_pass uuid, p_kind text, p_amount integer DEFAULT 1, p_note text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pass public.passes;
  v_prog public.programs;
  v_change int;
  v_new int;
BEGIN
  SELECT * INTO v_pass FROM public.passes WHERE id = p_pass FOR UPDATE;
  IF v_pass.id IS NULL THEN RAISE EXCEPTION 'Card not found'; END IF;
  IF NOT public.is_member(v_pass.business_id) THEN RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501'; END IF;
  SELECT * INTO v_prog FROM public.programs WHERE business_id = v_pass.business_id;
  IF v_prog.business_id IS NULL OR NOT v_prog.active THEN RAISE EXCEPTION 'Your loyalty card is paused'; END IF;

  IF p_kind = 'add' THEN
    v_change := greatest(1, least(coalesce(p_amount, 1), CASE WHEN v_prog.type = 'stamps' THEN 20 ELSE 100000 END));
    v_new := v_pass.balance + v_change;
    UPDATE public.passes SET balance = v_new, lifetime = lifetime + v_change, last_visit_at = now(), updated_at = now() WHERE id = p_pass;
  ELSIF p_kind = 'redeem' THEN
    IF v_pass.balance < v_prog.goal THEN RAISE EXCEPTION 'Not enough yet for the reward'; END IF;
    v_change := -v_prog.goal;
    v_new := v_pass.balance - v_prog.goal;
    UPDATE public.passes SET balance = v_new, rewards_redeemed = rewards_redeemed + 1, last_visit_at = now(), updated_at = now() WHERE id = p_pass;
  ELSIF p_kind = 'adjust' THEN
    IF NOT public.is_member(v_pass.business_id, ARRAY['owner', 'manager']) THEN RAISE EXCEPTION 'Only managers can correct a balance' USING ERRCODE = '42501'; END IF;
    v_new := greatest(0, v_pass.balance + coalesce(p_amount, 0));
    v_change := v_new - v_pass.balance;
    UPDATE public.passes SET balance = v_new, updated_at = now() WHERE id = p_pass;
  ELSE
    RAISE EXCEPTION 'Unknown action';
  END IF;

  INSERT INTO public.pass_events (pass_id, business_id, kind, change, balance_after, by_user, note)
  VALUES (p_pass, v_pass.business_id,
          CASE WHEN p_kind = 'add' THEN (CASE WHEN v_prog.type = 'stamps' THEN 'stamp' ELSE 'points' END) ELSE p_kind END,
          v_change, v_new, auth.uid(), left(p_note, 200));

  RETURN jsonb_build_object('balance', v_new, 'goal', v_prog.goal, 'reward_ready', v_new >= v_prog.goal, 'serial', v_pass.serial);
END;
$$;
REVOKE ALL ON FUNCTION public.apply_to_pass(uuid, text, integer, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_to_pass(uuid, text, integer, text) TO authenticated, service_role;

-- Numbers for the home screen.
CREATE OR REPLACE FUNCTION public.business_stats(p_business uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_goal int;
BEGIN
  IF NOT public.is_member(p_business) THEN RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501'; END IF;
  SELECT goal INTO v_goal FROM public.programs WHERE business_id = p_business;
  RETURN jsonb_build_object(
    'members', (SELECT count(*) FROM public.passes WHERE business_id = p_business),
    'joined_7d', (SELECT count(*) FROM public.passes WHERE business_id = p_business AND created_at > now() - interval '7 days'),
    'in_wallet', (SELECT count(*) FROM public.passes WHERE business_id = p_business AND (apple_added_at IS NOT NULL OR google_saved_at IS NOT NULL)),
    'visits_7d', (SELECT count(*) FROM public.pass_events WHERE business_id = p_business AND kind IN ('stamp', 'points') AND created_at > now() - interval '7 days'),
    'rewards_30d', (SELECT count(*) FROM public.pass_events WHERE business_id = p_business AND kind = 'redeem' AND created_at > now() - interval '30 days'),
    'ready', (SELECT count(*) FROM public.passes WHERE business_id = p_business AND balance >= coalesce(v_goal, 1)),
    'can_text', (SELECT count(*) FROM public.customers WHERE business_id = p_business AND marketing_consent AND phone IS NOT NULL),
    'days', (SELECT coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'joins', j, 'visits', v) ORDER BY d), '[]'::jsonb) FROM (
        SELECT d,
          (SELECT count(*) FROM public.passes p WHERE p.business_id = p_business AND p.created_at::date = d::date) AS j,
          (SELECT count(*) FROM public.pass_events e WHERE e.business_id = p_business AND e.kind IN ('stamp', 'points') AND e.created_at::date = d::date) AS v
        FROM generate_series(current_date - 13, current_date, interval '1 day') d) x)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.business_stats(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.business_stats(uuid) TO authenticated, service_role;

-- ─────────────────────────────── public: join page and customer card page ───────────────────────────────

-- What the join page needs to show. Only public things.
CREATE OR REPLACE FUNCTION public.public_business(p_slug text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'name', b.name, 'slug', b.slug, 'logo_url', b.logo_url, 'brand', b.brand,
    'program', jsonb_build_object('type', p.type, 'goal', p.goal, 'reward', p.reward, 'active', p.active),
    'design', d.published, 'artwork_url', d.artwork_url)
  FROM public.businesses b
  JOIN public.programs p ON p.business_id = b.id
  LEFT JOIN public.card_designs d ON d.business_id = b.id
  WHERE b.slug = lower(p_slug) AND b.status = 'active';
$$;
REVOKE ALL ON FUNCTION public.public_business(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.public_business(text) TO anon, authenticated, service_role;

-- A customer joins: makes (or finds) them and their card. Returns the card's private link token.
CREATE OR REPLACE FUNCTION public.public_join(p_slug text, p_name text, p_phone text, p_email text, p_consent boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_biz public.businesses;
  v_phone text := nullif(regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g'), '');
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_name text := left(trim(coalesce(p_name, '')), 80);
  v_cust uuid;
  v_token text;
BEGIN
  SELECT * INTO v_biz FROM public.businesses WHERE slug = lower(p_slug) AND status = 'active';
  IF v_biz.id IS NULL THEN RAISE EXCEPTION 'This card isn''t available'; END IF;
  IF v_name = '' THEN RAISE EXCEPTION 'Please add your name'; END IF;
  IF v_phone IS NULL AND v_email IS NULL THEN RAISE EXCEPTION 'Please add your mobile number or email'; END IF;
  -- UK mobiles typed as 07… are stored as +447…
  IF v_phone ~ '^07[0-9]{9}$' THEN v_phone := '+44' || substr(v_phone, 2); END IF;
  IF v_phone IS NOT NULL AND v_phone !~ '^\+?[0-9]{7,15}$' THEN RAISE EXCEPTION 'That mobile number doesn''t look right'; END IF;
  IF v_email IS NOT NULL AND v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'That email doesn''t look right'; END IF;

  SELECT id INTO v_cust FROM public.customers
  WHERE business_id = v_biz.id AND ((v_phone IS NOT NULL AND phone = v_phone) OR (v_email IS NOT NULL AND lower(email) = v_email))
  LIMIT 1;

  IF v_cust IS NULL THEN
    INSERT INTO public.customers (business_id, name, phone, email, marketing_consent, consent_at, source)
    VALUES (v_biz.id, v_name, v_phone, v_email, coalesce(p_consent, false), CASE WHEN p_consent THEN now() END, 'join_page')
    RETURNING id INTO v_cust;
  ELSIF p_consent THEN
    UPDATE public.customers SET marketing_consent = true, consent_at = coalesce(consent_at, now()) WHERE id = v_cust;
  END IF;

  INSERT INTO public.passes (business_id, customer_id) VALUES (v_biz.id, v_cust)
  ON CONFLICT (customer_id) DO NOTHING;
  SELECT auth_token INTO v_token FROM public.passes WHERE customer_id = v_cust;

  INSERT INTO public.pass_events (pass_id, business_id, kind, change, balance_after)
  SELECT p.id, v_biz.id, 'join', 0, p.balance FROM public.passes p
  WHERE p.customer_id = v_cust AND NOT EXISTS (SELECT 1 FROM public.pass_events e WHERE e.pass_id = p.id AND e.kind = 'join');

  RETURN jsonb_build_object('token', v_token);
END;
$$;
REVOKE ALL ON FUNCTION public.public_join(text, text, text, text, boolean) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.public_join(text, text, text, text, boolean) TO anon, authenticated, service_role;

-- A customer's own card page (by its private token).
CREATE OR REPLACE FUNCTION public.public_card(p_token text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'serial', p.serial, 'balance', p.balance, 'name', c.name,
    'business', jsonb_build_object('name', b.name, 'slug', b.slug, 'logo_url', b.logo_url, 'brand', b.brand),
    'program', jsonb_build_object('type', pr.type, 'goal', pr.goal, 'reward', pr.reward),
    'design', d.published)
  FROM public.passes p
  JOIN public.customers c ON c.id = p.customer_id
  JOIN public.businesses b ON b.id = p.business_id
  JOIN public.programs pr ON pr.business_id = b.id
  LEFT JOIN public.card_designs d ON d.business_id = b.id
  WHERE p.auth_token = p_token AND char_length(p_token) >= 32;
$$;
REVOKE ALL ON FUNCTION public.public_card(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.public_card(text) TO anon, authenticated, service_role;

-- ─────────────────────────────── pictures ───────────────────────────────

INSERT INTO storage.buckets (id, name, public) VALUES ('brand', 'brand', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Uploads go in u/<user id>/… (before a business exists) or b/<business id>/… (members).
DROP POLICY IF EXISTS "brand uploads" ON storage.objects;
CREATE POLICY "brand uploads" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'brand' AND (
      ((storage.foldername(name))[1] = 'u' AND (storage.foldername(name))[2] = auth.uid()::text)
      OR ((storage.foldername(name))[1] = 'b' AND (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
          AND public.is_member(((storage.foldername(name))[2])::uuid, ARRAY['owner', 'manager']))
    )
  );
DROP POLICY IF EXISTS "brand replace" ON storage.objects;
CREATE POLICY "brand replace" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'brand' AND owner = auth.uid());

COMMIT;

-- Check: every column should say true.
SELECT
  (SELECT count(*) = 8 FROM pg_tables WHERE schemaname = 'public'
     AND tablename IN ('businesses','business_members','programs','card_designs','customers','passes','pass_events','apple_registrations')) AS tables_made,
  NOT has_function_privilege('anon', 'public.create_business(text,text,text,jsonb,text,jsonb,jsonb)', 'EXECUTE') AS signup_locked_to_logged_in,
  NOT has_function_privilege('anon', 'public.apply_to_pass(uuid,text,integer,text)', 'EXECUTE') AS stamping_locked_to_staff,
  has_function_privilege('anon', 'public.public_join(text,text,text,text,boolean)', 'EXECUTE') AS join_page_works,
  EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'brand') AS picture_bucket_made;
