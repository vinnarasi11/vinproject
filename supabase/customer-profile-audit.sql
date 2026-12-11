-- Run in the Supabase SQL Editor as an authorized database operator.
-- All statements are read-only. Save these results before any migration.
BEGIN READ ONLY;

SELECT c.oid::regclass AS relation, pg_get_userbyid(c.relowner) AS owner,
       c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS force_rls, c.relacl AS acl
FROM pg_class AS c WHERE c.oid IN ('public.profiles'::regclass, 'public.admin_roles'::regclass, 'auth.users'::regclass);

SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles'
ORDER BY ordinal_position;

SELECT conname, pg_get_constraintdef(oid) AS definition
FROM pg_constraint WHERE conrelid = 'public.profiles'::regclass ORDER BY conname;

SELECT n.nspname, pg_get_userbyid(n.nspowner) AS owner, n.nspacl
FROM pg_namespace AS n WHERE n.nspname IN ('auth', 'public');

SELECT r.rolname, r.rolsuper, r.rolbypassrls,
       has_schema_privilege(r.oid, 'public', 'USAGE') AS public_usage,
       has_schema_privilege(r.oid, 'auth', 'USAGE') AS auth_usage,
       has_table_privilege(r.oid, 'public.profiles', 'SELECT') AS profile_select,
       has_table_privilege(r.oid, 'public.profiles', 'INSERT') AS profile_insert,
       has_table_privilege(r.oid, 'public.profiles', 'UPDATE') AS profile_update,
       has_column_privilege(r.oid, 'public.profiles', 'full_name', 'UPDATE') AS name_update,
       has_column_privilege(r.oid, 'public.profiles', 'contact_email', 'UPDATE') AS contact_email_update,
       has_column_privilege(r.oid, 'public.profiles', 'preferred_language', 'UPDATE') AS language_update,
       has_column_privilege(r.oid, 'public.profiles', 'avatar_url', 'UPDATE') AS avatar_update,
       has_column_privilege(r.oid, 'public.profiles', 'phone', 'UPDATE') AS phone_update,
       has_column_privilege(r.oid, 'public.profiles', 'id', 'UPDATE') AS id_update,
       has_table_privilege(r.oid, 'public.admin_roles', 'INSERT, UPDATE, DELETE') AS admin_role_write
FROM pg_roles AS r
WHERE r.rolname IN ('anon', 'authenticated', 'service_role', 'supabase_auth_admin', 'postgres')
ORDER BY r.rolname;

SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies WHERE schemaname = 'public' AND tablename IN ('profiles', 'admin_roles')
ORDER BY tablename, policyname;

SELECT t.tgname, t.tgenabled, pg_get_triggerdef(t.oid) AS trigger_definition,
       p.oid::regprocedure AS trigger_function, pg_get_userbyid(p.proowner) AS function_owner,
       p.prosecdef AS security_definer, p.proconfig, p.proacl,
       has_function_privilege('supabase_auth_admin', p.oid, 'EXECUTE') AS auth_admin_execute,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_execute,
       pg_get_functiondef(p.oid) AS function_definition
FROM pg_trigger AS t JOIN pg_proc AS p ON p.oid = t.tgfoid
WHERE t.tgrelid = 'auth.users'::regclass AND NOT t.tgisinternal
ORDER BY t.tgname;

-- Fingerprint the live ownership and mode first. The rollback runbook uses these results.
SELECT p.oid::regprocedure AS function_signature, pg_get_userbyid(p.proowner) AS owner,
       p.prosecdef AS security_definer, p.proconfig, p.proacl
FROM pg_proc AS p
WHERE p.oid IN (to_regprocedure('public.handle_new_user()'), to_regprocedure('public.sync_auth_profile()'));

SELECT count(*) FILTER (WHERE p.id IS NULL) AS users_missing_profiles,
       count(*) FILTER (WHERE a.user_id IS NOT NULL) AS users_with_admin_role
FROM auth.users AS u LEFT JOIN public.profiles AS p ON p.id = u.id
LEFT JOIN public.admin_roles AS a ON a.user_id = u.id;

ROLLBACK;
