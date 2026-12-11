BEGIN;

ALTER POLICY catalog_read_active_templates ON public.templates TO authenticated;
ALTER POLICY catalog_read_active_versions ON public.template_versions TO authenticated;

COMMIT;
