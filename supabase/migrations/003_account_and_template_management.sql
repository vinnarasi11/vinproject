BEGIN;

ALTER TABLE public.templates ADD COLUMN IF NOT EXISTS is_listed boolean NOT NULL DEFAULT true;

GRANT SELECT ON public.templates, public.template_versions TO anon, authenticated;
GRANT SELECT ON public.admin_roles TO authenticated;
GRANT SELECT, UPDATE ON public.templates TO service_role;
GRANT INSERT ON public.templates, public.template_versions TO service_role;
GRANT SELECT ON public.admin_roles TO service_role;

DROP POLICY IF EXISTS catalog_read_active_templates ON public.templates;
CREATE POLICY catalog_read_active_templates ON public.templates
  FOR SELECT TO anon, authenticated USING (is_active);
DROP POLICY IF EXISTS catalog_read_active_versions ON public.template_versions;
CREATE POLICY catalog_read_active_versions ON public.template_versions
  FOR SELECT TO anon, authenticated USING (
    EXISTS (SELECT 1 FROM public.templates WHERE id = template_id AND is_active)
  );
DROP POLICY IF EXISTS admin_read_own_role ON public.admin_roles;
CREATE POLICY admin_read_own_role ON public.admin_roles
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.create_catalog_template(
  p_name text, p_category text, p_description text, p_background text, p_accent text
) RETURNS void LANGUAGE sql SET search_path = '' AS $$
  WITH created AS (
    INSERT INTO public.templates (slug, name, category, description)
    VALUES ('custom-' || p_category || '-' || pg_catalog.gen_random_uuid(), p_name, p_category, p_description)
    RETURNING id
  )
  INSERT INTO public.template_versions (template_id, version, design_config)
  SELECT id, 1, pg_catalog.jsonb_build_object('backgroundColor', p_background, 'primaryColor', p_accent, 'textColor', p_accent)
  FROM created;
$$;

REVOKE ALL ON FUNCTION public.create_catalog_template(text, text, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_catalog_template(text, text, text, text, text)
  TO service_role;

CREATE OR REPLACE FUNCTION public.sync_auth_profile() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.profiles
  SET email = NEW.email, phone = NEW.phone,
      full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', full_name)
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_auth_profile() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_contact_updated ON auth.users;
CREATE TRIGGER on_auth_contact_updated
AFTER UPDATE OF phone, email, raw_user_meta_data ON auth.users
FOR EACH ROW
WHEN (OLD.phone IS DISTINCT FROM NEW.phone OR OLD.email IS DISTINCT FROM NEW.email
      OR OLD.raw_user_meta_data IS DISTINCT FROM NEW.raw_user_meta_data)
EXECUTE FUNCTION public.sync_auth_profile();

CREATE OR REPLACE FUNCTION public.require_listed_template_for_new_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM 1
  FROM public.templates AS t
  JOIN public.template_versions AS v ON v.template_id = t.id
  WHERE v.id = NEW.template_version_id AND t.is_active AND t.is_listed
  FOR SHARE OF t;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This template is unavailable for new invitations.' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.require_listed_template_for_new_event() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS require_listed_template_for_new_event ON public.events;
CREATE TRIGGER require_listed_template_for_new_event BEFORE INSERT ON public.events
FOR EACH ROW EXECUTE FUNCTION public.require_listed_template_for_new_event();

COMMIT;
