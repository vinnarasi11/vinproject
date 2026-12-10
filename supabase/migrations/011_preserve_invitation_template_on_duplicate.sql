BEGIN;

CREATE OR REPLACE FUNCTION public.duplicate_invitation_draft(p_event_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    customer_id uuid := auth.uid();
    source_event public.events%ROWTYPE;
    source_version public.invitation_versions%ROWTYPE;
    copy_id uuid;
    copy_title text;
BEGIN
    IF customer_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
    END IF;
    SELECT * INTO source_event FROM public.events
    WHERE id = p_event_id AND owner_id = customer_id AND status = 'draft'
    FOR SHARE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Draft invitation not found' USING ERRCODE = 'P0002';
    END IF;
    SELECT * INTO source_version FROM public.invitation_versions
    WHERE event_id = p_event_id AND status = 'draft'
    ORDER BY version DESC LIMIT 1;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Draft version not found' USING ERRCODE = 'P0002';
    END IF;

    copy_title := left(source_event.title, 93) || ' (Copy)';
    INSERT INTO public.events (
        owner_id, template_version_id, category, title, host_name, description, event_date,
        event_time, timezone, venue, address, map_url, language
    ) VALUES (
        customer_id, source_version.template_version_id, source_event.category, copy_title,
        source_event.host_name, source_event.description, source_event.event_date, source_event.event_time,
        source_event.timezone, source_event.venue, source_event.address, source_event.map_url, source_event.language
    ) RETURNING id INTO copy_id;

    INSERT INTO public.invitation_versions(event_id, template_version_id, version, status, content, design)
    VALUES (copy_id, source_version.template_version_id, 1, 'draft',
        jsonb_set(source_version.content, '{title}', to_jsonb(copy_title)),
        source_version.design - 'coverMediaId' - 'backgroundMediaId' - 'galleryMediaIds');

    INSERT INTO public.event_sessions (
        event_id, title, description, session_date, start_time, end_time, venue, address, map_url, sort_order
    )
    SELECT copy_id, title, description, session_date, start_time, end_time, venue, address, map_url, sort_order
    FROM public.event_sessions WHERE event_id = source_event.id;
    RETURN copy_id;
END;
$$;

REVOKE ALL ON FUNCTION public.duplicate_invitation_draft(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.duplicate_invitation_draft(uuid) TO authenticated;

COMMIT;
