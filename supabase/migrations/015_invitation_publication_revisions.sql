BEGIN;

CREATE OR REPLACE FUNCTION public.write_invitation_draft(p_event_id uuid, p_details jsonb, p_design jsonb, p_expected_updated_at timestamptz)
 RETURNS timestamptz
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_user_id uuid;
    v_event_id uuid;
    v_draft_id uuid;
    v_updated_at timestamptz;
    v_session jsonb;
    v_sort_order integer := 0;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    -- Validate basic input structure
    IF jsonb_typeof(p_details) IS DISTINCT FROM 'object'
       OR jsonb_typeof(p_design) IS DISTINCT FROM 'object'
       OR pg_column_size(p_details) > 65536 OR pg_column_size(p_design) > 8192
    THEN
        RAISE EXCEPTION 'Invalid invitation data'
            USING ERRCODE = '22023';
    END IF;

    IF p_details ? 'agenda' THEN
        IF jsonb_typeof(p_details->'agenda')
            IS DISTINCT FROM 'array'
        THEN
            RAISE EXCEPTION 'Invalid agenda'
                USING ERRCODE = '22023';
        END IF;

        IF jsonb_array_length(p_details->'agenda') > 20
        THEN
            RAISE EXCEPTION 'Maximum 20 agenda sessions'
                USING ERRCODE = '22023';
        END IF;
    END IF;

    -- Verify ownership and lock the event
    SELECT id, updated_at
    INTO v_event_id, v_updated_at
    FROM public.events
    WHERE id = p_event_id
      AND owner_id = v_user_id
      AND status IN ('draft','published')
    FOR UPDATE;

    IF v_event_id IS NULL THEN
        RAISE EXCEPTION 'Editable invitation not found'
            USING ERRCODE = 'P0002';
    END IF;

    IF v_updated_at IS DISTINCT FROM p_expected_updated_at THEN
        RAISE EXCEPTION 'Draft changed since it was opened' USING ERRCODE = '40001';
    END IF;

    -- Find the existing draft version
    SELECT id
    INTO v_draft_id
    FROM public.invitation_versions
    WHERE event_id = v_event_id
      AND status = 'draft'
    ORDER BY version DESC
    LIMIT 1
    FOR UPDATE;

    IF v_draft_id IS NULL THEN
        RAISE EXCEPTION 'Draft version not found'
            USING ERRCODE = 'P0002';
    END IF;

    -- Update event details
    UPDATE public.events
    SET
        title = COALESCE(
            NULLIF(p_details->>'title', ''),
            'Untitled Invitation'
        ),
        host_name = COALESCE(
            NULLIF(p_details->>'hostName', ''),
            'Host'
        ),
        event_date = CASE WHEN status = 'published' THEN event_date ELSE NULLIF(p_details->>'date', '')::date END,
        event_time = CASE WHEN status = 'published' THEN event_time ELSE NULLIF(p_details->>'time', '')::time END,
        venue = NULLIF(p_details->>'venue', ''),
        address = NULLIF(p_details->>'address', ''),
        description = NULLIF(
            p_details->>'description', ''
        ),
        map_url = NULLIF(p_details->>'mapUrl', ''),
        updated_at = now()
    WHERE id = v_event_id
      AND owner_id = v_user_id
      AND status IN ('draft','published')
    RETURNING updated_at INTO v_updated_at;

    -- Update draft content and design
    UPDATE public.invitation_versions
    SET
        content = p_details,
        design = p_design
    WHERE id = v_draft_id
      AND event_id = v_event_id
      AND status = 'draft';

    -- Replace existing agenda sessions
    DELETE FROM public.event_sessions
    WHERE event_id = v_event_id;

    FOR v_session IN
        SELECT value
        FROM jsonb_array_elements(
            COALESCE(
                p_details->'agenda',
                '[]'::jsonb
            )
        )
    LOOP
        IF coalesce(v_session->>'title', '') = '' OR coalesce(v_session->>'date', '') = ''
            OR coalesce(v_session->>'time', '') = '' THEN
            CONTINUE;
        END IF;

        INSERT INTO public.event_sessions (
            event_id,
            title,
            session_date,
            start_time,
            venue,
            description,
            sort_order
        )
        VALUES (
            v_event_id,
            v_session->>'title',
            (v_session->>'date')::date,
            (v_session->>'time')::time,
            NULLIF(v_session->>'venue', ''),
            NULLIF(v_session->>'description', ''),
            v_sort_order
        );

        v_sort_order := v_sort_order + 1;
    END LOOP;

    RETURN v_updated_at;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_invitation_draft(p_event_id uuid, p_details jsonb, p_design jsonb, p_expected_updated_at timestamptz)
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    revision timestamptz;
BEGIN
    PERFORM public.validate_draft_payload(p_details,p_design);
    SELECT updated_at INTO revision FROM public.events
    WHERE id = p_event_id AND owner_id = auth.uid() AND status IN ('draft','published') FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Editable invitation not found' USING ERRCODE = 'P0002';
    END IF;
    IF revision IS DISTINCT FROM p_expected_updated_at THEN
        IF EXISTS (SELECT 1 FROM public.invitation_save_receipts
            WHERE event_id = p_event_id AND previous_revision = p_expected_updated_at AND saved_revision = revision)
            AND EXISTS (SELECT 1 FROM public.invitation_versions WHERE event_id = p_event_id AND status = 'draft'
                AND content = p_details AND design = (p_design - 'coverImage' - 'backgroundImage')) THEN
            RETURN revision;
        END IF;
        RAISE EXCEPTION 'Draft changed since it was opened' USING ERRCODE = '40001';
    END IF;
    revision := public.write_invitation_draft(p_event_id,p_details,p_design,p_expected_updated_at);
    INSERT INTO public.invitation_save_receipts VALUES (p_event_id,p_expected_updated_at,revision)
    ON CONFLICT (event_id) DO UPDATE SET previous_revision = excluded.previous_revision, saved_revision = excluded.saved_revision;
    RETURN revision;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_invitation_publication(p_event_id uuid, p_publish boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    event_record public.events%ROWTYPE;
    draft_record public.invitation_versions%ROWTYPE;
    published_id uuid;
BEGIN
    SELECT * INTO event_record FROM public.events
    WHERE id = p_event_id AND owner_id = auth.uid() FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invitation not found' USING ERRCODE = 'P0002';
    END IF;
    IF p_publish IS TRUE AND event_record.status IN ('draft','published') THEN
        SELECT * INTO draft_record FROM public.invitation_versions
        WHERE event_id = p_event_id AND status = 'draft' ORDER BY version DESC LIMIT 1;
        IF NOT FOUND OR nullif(draft_record.content->>'date','') IS NULL OR nullif(draft_record.content->>'time','') IS NULL
            OR coalesce(btrim(draft_record.content->>'title'), '') = ''
            OR coalesce(btrim(draft_record.content->>'hostName'), '') = '' THEN
            RAISE EXCEPTION 'Complete the title, host, date and time before publishing' USING ERRCODE = '22023';
        END IF;
        IF EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(draft_record.content->'agenda', '[]'::jsonb)) item
            WHERE coalesce(btrim(item->>'title'), '') = '' OR coalesce(item->>'date', '') = ''
                OR coalesce(item->>'time', '') = '') THEN
            RAISE EXCEPTION 'Complete or remove unfinished agenda entries before publishing' USING ERRCODE = '22023';
        END IF;
        IF EXISTS (SELECT 1 FROM public.invitation_versions
            WHERE id = event_record.published_version_id AND content = draft_record.content AND design = draft_record.design) THEN
            RETURN p_event_id;
        END IF;
        INSERT INTO public.invitation_versions (event_id, template_version_id, version, status, content, design)
        SELECT p_event_id, draft_record.template_version_id, max(version) + 1, 'published', draft_record.content, draft_record.design
        FROM public.invitation_versions WHERE event_id = p_event_id
        RETURNING id INTO published_id;
        UPDATE public.events SET status = 'published', published_version_id = published_id, published_at = now(),
            event_date = (draft_record.content->>'date')::date, event_time = (draft_record.content->>'time')::time
        WHERE id = p_event_id;
    ELSIF p_publish IS FALSE AND event_record.status = 'published' THEN
        UPDATE public.events SET status = 'draft', published_version_id = NULL, published_at = NULL
        WHERE id = p_event_id;
    ELSIF p_publish IS FALSE AND event_record.status = 'draft' THEN
        RETURN p_event_id;
    ELSE
        RAISE EXCEPTION 'Invitation status does not allow publication changes' USING ERRCODE = '22023';
    END IF;
    RETURN p_event_id;
END;
$$;


CREATE FUNCTION public.rotate_invitation_link(p_event_id uuid)
RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
    UPDATE public.events SET public_token = replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','')
    WHERE id = p_event_id AND owner_id = auth.uid() AND status = 'published'
    RETURNING public_token
$$;
REVOKE ALL ON FUNCTION public.rotate_invitation_link(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rotate_invitation_link(uuid) TO authenticated;

ALTER POLICY workflow_create_media ON public.media_assets WITH CHECK (
    bucket_name = 'invitation-media' AND media_type = 'image' AND mime_type = 'image/webp'
    AND (storage.foldername(storage_path))[1] = (SELECT auth.uid())::text
    AND (storage.foldername(storage_path))[2] = event_id::text
    AND (storage.foldername(storage_path))[3] = purpose
    AND EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = bucket_name AND o.name = storage_path)
    AND EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.owner_id = (SELECT auth.uid()) AND e.status IN ('draft','published')));
ALTER POLICY invitation_media_insert ON storage.objects WITH CHECK (
    bucket_id = 'invitation-media' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (SELECT 1 FROM public.events e WHERE e.id::text = (storage.foldername(name))[2]
        AND e.owner_id = (SELECT auth.uid()) AND e.status IN ('draft','published')));
COMMIT;
