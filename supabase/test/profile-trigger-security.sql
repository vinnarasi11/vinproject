-- Run only on a disposable, migrated Supabase database as a DB owner that can SET ROLE.
BEGIN;

DO $audit$
BEGIN
    IF has_schema_privilege('anon', 'public', 'USAGE')
       AND has_table_privilege('anon', 'public.profiles', 'SELECT') THEN
        RAISE EXCEPTION 'Anon can read profiles';
    END IF;
    IF has_table_privilege('authenticated', 'public.profiles', 'INSERT')
       OR has_column_privilege('authenticated', 'public.profiles', 'phone', 'UPDATE')
       OR has_column_privilege('authenticated', 'public.profiles', 'id', 'UPDATE')
       OR has_function_privilege('authenticated', 'public.handle_new_user()', 'EXECUTE') THEN
        RAISE EXCEPTION 'Customer profile privileges are too broad';
    END IF;
END;
$audit$;

SELECT set_config('test.customer_id', gen_random_uuid()::text, true);
SELECT set_config('test.other_id', gen_random_uuid()::text, true);
SELECT set_config('test.rejected_id', gen_random_uuid()::text, true);

SET LOCAL ROLE supabase_auth_admin;
INSERT INTO auth.users (id, phone, raw_user_meta_data)
VALUES
  (current_setting('test.customer_id')::uuid, '12025550161', '{"full_name":"Customer","contact_email":"customer@example.invalid","role":"super_admin"}'),
  (current_setting('test.other_id')::uuid, '12025550162', '{"full_name":"Other"}');
UPDATE auth.users SET raw_user_meta_data = '{"full_name":"Synced customer"}'
WHERE id = current_setting('test.customer_id')::uuid;
RESET ROLE;

ALTER TABLE public.profiles ADD CONSTRAINT test_profile_write_failure CHECK (full_name <> 'Reject fixture') NOT VALID;
SET LOCAL ROLE supabase_auth_admin;
DO $atomic$
BEGIN
    BEGIN
        INSERT INTO auth.users (id, phone, raw_user_meta_data)
        VALUES (current_setting('test.rejected_id')::uuid, '12025550163', '{"full_name":"Reject fixture"}');
        RAISE EXCEPTION 'An Auth insert survived a failed profile trigger';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    IF EXISTS (SELECT 1 FROM auth.users WHERE id = current_setting('test.rejected_id')::uuid) THEN
        RAISE EXCEPTION 'Profile trigger failure left an Auth row behind';
    END IF;
END;
$atomic$;
RESET ROLE;

DO $roles$
BEGIN
    IF EXISTS (SELECT 1 FROM public.admin_roles WHERE user_id = current_setting('test.customer_id')::uuid)
       OR EXISTS (SELECT 1 FROM public.profiles WHERE id = current_setting('test.rejected_id')::uuid) THEN
        RAISE EXCEPTION 'Unexpected administrator role or orphaned profile';
    END IF;
END;
$roles$;

SELECT set_config('request.jwt.claim.sub', current_setting('test.customer_id'), true);
SET LOCAL ROLE authenticated;
DO $rls$
DECLARE
    modified integer;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.profiles WHERE id = auth.uid()
          AND full_name = 'Synced customer' AND contact_email = 'customer@example.invalid'
    ) THEN
        RAISE EXCEPTION 'Auth worker failed to create or sync the customer profile';
    END IF;
    IF EXISTS (SELECT 1 FROM public.profiles WHERE id = current_setting('test.other_id')::uuid) THEN
        RAISE EXCEPTION 'Customer can read another profile';
    END IF;
    UPDATE public.profiles SET full_name = 'Attempted overwrite' WHERE id = current_setting('test.other_id')::uuid;
    GET DIAGNOSTICS modified = ROW_COUNT;
    IF modified <> 0 THEN RAISE EXCEPTION 'Customer can update another profile'; END IF;
END;
$rls$;
RESET ROLE;

ROLLBACK;
