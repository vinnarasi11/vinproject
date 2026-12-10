BEGIN;

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS contact_email text;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    INSERT INTO public.profiles(id, full_name, email, phone, contact_email)
    VALUES (
        NEW.id, left(coalesce(btrim(NEW.raw_user_meta_data->>'full_name'), ''), 100),
        NEW.email, NEW.phone,
        nullif(left(btrim(NEW.raw_user_meta_data->>'contact_email'), 254), '')
    ) ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_auth_profile() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    UPDATE public.profiles
    SET email = NEW.email, phone = NEW.phone,
        full_name = CASE WHEN NEW.raw_user_meta_data->>'full_name' IS DISTINCT FROM OLD.raw_user_meta_data->>'full_name'
                    THEN coalesce(nullif(left(btrim(NEW.raw_user_meta_data->>'full_name'), 100), ''), full_name)
                    ELSE full_name END
    WHERE id = NEW.id;
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_user(), public.sync_auth_profile() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, contact_email, preferred_language, avatar_url) ON public.profiles TO authenticated;
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY customer_profile_read ON public.profiles FOR SELECT TO authenticated
USING (id = (SELECT auth.uid()));
CREATE POLICY customer_profile_update ON public.profiles FOR UPDATE TO authenticated
USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));

ALTER TABLE public.profiles ADD CONSTRAINT customer_profile_contact_length
CHECK (contact_email IS NULL OR length(contact_email) <= 254) NOT VALID;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('customer-avatars', 'customer-avatars', false, 5242880, ARRAY['image/webp'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY customer_avatar_access ON storage.objects FOR ALL TO authenticated
USING (bucket_id = 'customer-avatars' AND name = (SELECT auth.uid())::text || '/avatar.webp')
WITH CHECK (bucket_id = 'customer-avatars' AND name = (SELECT auth.uid())::text || '/avatar.webp');

COMMIT;
