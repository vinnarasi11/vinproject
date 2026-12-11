BEGIN;

-- These trigger functions are private and are called by auth.users triggers.
-- Accept the reviewed profile functions from migrations 003 and 009.
-- Refuse to modify unknown live bodies or missing/disabled triggers.
DO $audit$
DECLARE
    profile_oid regclass := 'public.profiles'::regclass;
    trusted_owner oid := 'postgres'::regrole;
    spec record;
    function_oid regprocedure;
    actual_body text;
BEGIN
    IF NOT has_schema_privilege(trusted_owner, 'public', 'USAGE')
      OR NOT has_table_privilege(trusted_owner, profile_oid, 'SELECT')
      OR NOT has_table_privilege(trusted_owner, profile_oid, 'INSERT')
      OR NOT has_table_privilege(trusted_owner, profile_oid, 'UPDATE')
      OR NOT EXISTS (
        SELECT 1 FROM pg_class AS c
        JOIN pg_roles AS r ON r.oid = trusted_owner
        WHERE c.oid = profile_oid AND c.relrowsecurity
          AND (r.rolsuper OR r.rolbypassrls OR (c.relowner = r.oid AND NOT c.relforcerowsecurity))
      ) THEN
        RAISE EXCEPTION 'Profiles RLS or trusted trigger-owner permissions differ from the expected Supabase schema; run the customer profile audit first';
    END IF;

    FOR spec IN SELECT * FROM (
        VALUES
        ('handle_new_user', 'on_auth_user_created', ARRAY[$insert$
BEGIN
    INSERT INTO public.profiles(id, full_name, email, phone, contact_email)
    VALUES (
        NEW.id, left(coalesce(btrim(NEW.raw_user_meta_data->>'full_name'), ''), 100),
        NEW.email, NEW.phone,
        nullif(left(btrim(NEW.raw_user_meta_data->>'contact_email'), 254), '')
    ) ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$insert$]),
        ('sync_auth_profile', 'on_auth_contact_updated', ARRAY[$update$
BEGIN
    UPDATE public.profiles
    SET email = NEW.email, phone = NEW.phone,
        full_name = CASE WHEN NEW.raw_user_meta_data->>'full_name' IS DISTINCT FROM OLD.raw_user_meta_data->>'full_name'
                    THEN coalesce(nullif(left(btrim(NEW.raw_user_meta_data->>'full_name'), 100), ''), full_name)
                    ELSE full_name END
    WHERE id = NEW.id;
    RETURN NEW;
END;
$update$, $legacy$
BEGIN
  UPDATE public.profiles
  SET email = NEW.email, phone = NEW.phone,
      full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', full_name)
  WHERE id = NEW.id;
  RETURN NEW;
END;
$legacy$])
    ) AS specs(function_name, trigger_name, expected_bodies)
    LOOP
        function_oid := to_regprocedure(format('public.%I()', spec.function_name));
        SELECT p.prosrc INTO actual_body
        FROM pg_proc AS p JOIN pg_language AS l ON l.oid = p.prolang
        WHERE p.oid = function_oid AND p.prorettype = 'trigger'::regtype AND l.lanname = 'plpgsql';

        IF actual_body IS NULL OR NOT EXISTS (
             SELECT 1 FROM unnest(spec.expected_bodies) AS expected(body)
             WHERE regexp_replace(btrim(actual_body, E'\n\r\t '), '\s+', ' ', 'g')
                 = regexp_replace(btrim(expected.body, E'\n\r\t '), '\s+', ' ', 'g')
           ) THEN
            RAISE EXCEPTION 'Unknown body or missing function public.%(); run the profile audit', spec.function_name;
        END IF;

        IF NOT EXISTS (
             SELECT 1 FROM pg_trigger AS t
             WHERE t.tgrelid = 'auth.users'::regclass AND t.tgfoid = function_oid
               AND t.tgname = spec.trigger_name AND t.tgenabled IN ('O', 'A')
           ) THEN
            RAISE EXCEPTION 'Missing, disabled, or differently bound auth.users trigger % for public.%(); run the profile audit',
              spec.trigger_name, spec.function_name;
        END IF;

        EXECUTE format('ALTER FUNCTION public.%I() OWNER TO postgres', spec.function_name);
        EXECUTE format('ALTER FUNCTION public.%I() SECURITY DEFINER', spec.function_name);
        EXECUTE format('ALTER FUNCTION public.%I() SET search_path TO %L', spec.function_name, '');
        EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%I() FROM PUBLIC, anon, authenticated', spec.function_name);
    END LOOP;
END;
$audit$;

COMMIT;
