-- Apply manually ONLY to the isolated test project after the normal migrations.
-- Replace both placeholders with that project's reference and a random 32+ character marker.
BEGIN;
CREATE TABLE public.hosted_e2e_guard (
    project_ref text PRIMARY KEY CHECK (project_ref ~ '^[a-z]{20}$'),
    marker text NOT NULL CHECK (length(marker) >= 32)
);
ALTER TABLE public.hosted_e2e_guard ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hosted_e2e_guard FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.hosted_e2e_guard TO service_role;
INSERT INTO public.hosted_e2e_guard VALUES ('REPLACE_TEST_PROJECT_REF', 'REPLACE_WITH_UNIQUE_TEST_MARKER');
GRANT SELECT, INSERT ON public.admin_roles TO service_role;

CREATE FUNCTION public.hosted_e2e_block_sms(event jsonb) RETURNS jsonb
LANGUAGE sql SET search_path = '' AS $$
    SELECT '{"error":{"http_code":403,"message":"External SMS delivery is disabled in this test project."}}'::jsonb
$$;
REVOKE ALL ON FUNCTION public.hosted_e2e_block_sms(jsonb) FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.hosted_e2e_block_sms(jsonb) TO supabase_auth_admin;
COMMIT;
