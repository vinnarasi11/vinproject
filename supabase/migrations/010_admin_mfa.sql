BEGIN;

ALTER FUNCTION public.get_workspace_records(boolean) RENAME TO workspace_records_internal;
REVOKE ALL ON FUNCTION public.workspace_records_internal(boolean) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.get_workspace_records(p_admin boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF p_admin AND (auth.jwt()->>'aal') IS DISTINCT FROM 'aal2' THEN
        RAISE EXCEPTION 'Multi-factor authentication required' USING ERRCODE = '42501';
    END IF;
    RETURN public.workspace_records_internal(p_admin);
END;
$$;

ALTER FUNCTION public.moderate_invitation(uuid) RENAME TO moderate_invitation_internal;
REVOKE ALL ON FUNCTION public.moderate_invitation_internal(uuid) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.moderate_invitation(p_event_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF (auth.jwt()->>'aal') IS DISTINCT FROM 'aal2' THEN
        RAISE EXCEPTION 'Multi-factor authentication required' USING ERRCODE = '42501';
    END IF;
    PERFORM public.moderate_invitation_internal(p_event_id);
END;
$$;

REVOKE ALL ON FUNCTION public.get_workspace_records(boolean), public.moderate_invitation(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_workspace_records(boolean), public.moderate_invitation(uuid) TO authenticated;

COMMIT;
