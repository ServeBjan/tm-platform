-- 30 Nov 2026: uploads to the "brand" bucket were refused ("new row violates row-level security policy").
-- Storage returns the new file after saving it, which also needs a read rule — there wasn't one.
-- Adds read + replace rules limited to the same folders people can upload to. Safe to run more than once.

BEGIN;

DROP POLICY IF EXISTS "brand read own folders" ON storage.objects;
CREATE POLICY "brand read own folders" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'brand' AND (
      ((storage.foldername(name))[1] = 'u' AND (storage.foldername(name))[2] = auth.uid()::text)
      OR ((storage.foldername(name))[1] = 'b' AND (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
          AND public.is_member(((storage.foldername(name))[2])::uuid))
    )
  );

DROP POLICY IF EXISTS "brand replace" ON storage.objects;
CREATE POLICY "brand replace" ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'brand' AND (
      ((storage.foldername(name))[1] = 'u' AND (storage.foldername(name))[2] = auth.uid()::text)
      OR ((storage.foldername(name))[1] = 'b' AND (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
          AND public.is_member(((storage.foldername(name))[2])::uuid, ARRAY['owner', 'manager']))
    )
  )
  WITH CHECK (
    bucket_id = 'brand' AND (
      ((storage.foldername(name))[1] = 'u' AND (storage.foldername(name))[2] = auth.uid()::text)
      OR ((storage.foldername(name))[1] = 'b' AND (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
          AND public.is_member(((storage.foldername(name))[2])::uuid, ARRAY['owner', 'manager']))
    )
  );

COMMIT;

-- Check: both should say true.
SELECT
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'brand read own folders') AS read_rule_added,
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'brand replace' AND with_check IS NOT NULL) AS replace_rule_fixed;
