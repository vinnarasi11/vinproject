BEGIN;

CREATE TABLE public.account_sign_in_state (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  last_signed_in_at timestamptz NOT NULL
);

ALTER TABLE public.account_sign_in_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.account_sign_in_state FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.account_sign_in_state TO service_role;

CREATE FUNCTION public.record_account_sign_in() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.last_sign_in_at IS NOT NULL THEN
    INSERT INTO public.account_sign_in_state (user_id, last_signed_in_at)
    VALUES (NEW.id, NEW.last_sign_in_at)
    ON CONFLICT (user_id) DO UPDATE
      SET last_signed_in_at = EXCLUDED.last_signed_in_at
      WHERE account_sign_in_state.last_signed_in_at < EXCLUDED.last_signed_in_at;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.record_account_sign_in() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER record_account_sign_in_on_insert
AFTER INSERT ON auth.users
FOR EACH ROW WHEN (NEW.last_sign_in_at IS NOT NULL)
EXECUTE FUNCTION public.record_account_sign_in();

CREATE TRIGGER record_account_sign_in_on_update
AFTER UPDATE OF last_sign_in_at ON auth.users
FOR EACH ROW WHEN (OLD.last_sign_in_at IS DISTINCT FROM NEW.last_sign_in_at)
EXECUTE FUNCTION public.record_account_sign_in();

INSERT INTO public.account_sign_in_state (user_id, last_signed_in_at)
SELECT id, last_sign_in_at
FROM auth.users
WHERE last_sign_in_at IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;

COMMIT;
