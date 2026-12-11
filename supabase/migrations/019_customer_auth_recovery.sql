BEGIN;

-- Migration 009 creates profiles atomically with auth.users. Repair any older
-- missing rows without modifying a profile that already exists.
INSERT INTO public.profiles (id, full_name, email, phone, contact_email)
SELECT id,
       left(coalesce(btrim(raw_user_meta_data->>'full_name'), ''), 100),
       email, phone,
       nullif(left(btrim(raw_user_meta_data->>'contact_email'), 254), '')
FROM auth.users
ON CONFLICT (id) DO NOTHING;

CREATE TABLE public.customer_recovery_grants (
    user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
    token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
    phone_confirmed_at timestamptz NOT NULL,
    expires_at timestamptz NOT NULL
);

ALTER TABLE public.customer_recovery_grants ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.customer_recovery_grants FROM PUBLIC, anon, authenticated, service_role;
CREATE INDEX customer_recovery_grants_expires_at_idx ON public.customer_recovery_grants (expires_at);

CREATE FUNCTION public.customer_can_recover_phone(p_phone text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $sql$
    SELECT EXISTS (
        SELECT 1 FROM auth.users AS u
        JOIN public.profiles AS p ON p.id = u.id
        WHERE u.phone IN (p_phone, ltrim(p_phone, '+')) AND u.phone_confirmed_at IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM public.admin_roles AS a WHERE a.user_id = u.id)
          AND NOT EXISTS (SELECT 1 FROM auth.mfa_factors AS f WHERE f.user_id = u.id AND f.status = 'verified')
    );
$sql$;

CREATE FUNCTION public.issue_customer_recovery_grant(p_user_id uuid, p_token_hash text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $sql$
BEGIN
    DELETE FROM public.customer_recovery_grants WHERE expires_at <= now();

    INSERT INTO public.customer_recovery_grants (user_id, token_hash, phone_confirmed_at, expires_at)
    SELECT u.id, p_token_hash, u.phone_confirmed_at, now() + interval '5 minutes'
    FROM auth.users AS u
    JOIN public.profiles AS p ON p.id = u.id
    WHERE u.id = p_user_id AND u.phone IS NOT NULL AND u.phone_confirmed_at IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM public.admin_roles AS a WHERE a.user_id = u.id)
      AND NOT EXISTS (SELECT 1 FROM auth.mfa_factors AS f WHERE f.user_id = u.id AND f.status = 'verified')
    ON CONFLICT (user_id) DO UPDATE
        SET token_hash = excluded.token_hash, phone_confirmed_at = excluded.phone_confirmed_at,
            expires_at = excluded.expires_at;

    RETURN FOUND;
END;
$sql$;

CREATE FUNCTION public.consume_customer_recovery_grant(p_token_hash text)
RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $sql$
    DELETE FROM public.customer_recovery_grants AS g
    USING auth.users AS u
    WHERE g.token_hash = p_token_hash AND g.expires_at > now()
      AND g.user_id = u.id AND u.phone IS NOT NULL AND g.phone_confirmed_at = u.phone_confirmed_at
      AND NOT EXISTS (SELECT 1 FROM public.admin_roles AS a WHERE a.user_id = u.id)
      AND NOT EXISTS (SELECT 1 FROM auth.mfa_factors AS f WHERE f.user_id = u.id AND f.status = 'verified')
    RETURNING g.user_id;
$sql$;

REVOKE EXECUTE ON FUNCTION public.issue_customer_recovery_grant(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.consume_customer_recovery_grant(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.customer_can_recover_phone(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.issue_customer_recovery_grant(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.consume_customer_recovery_grant(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.customer_can_recover_phone(text) TO service_role;

COMMIT;
