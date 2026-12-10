BEGIN;

CREATE OR REPLACE FUNCTION public.get_workspace_records(p_admin boolean DEFAULT false)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT public.workspace_records_internal(p_admin);
$$;

CREATE OR REPLACE FUNCTION public.moderate_invitation(p_event_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
    SELECT public.moderate_invitation_internal(p_event_id);
$$;

COMMIT;
