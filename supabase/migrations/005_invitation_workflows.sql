BEGIN;

CREATE FUNCTION public.advance_invitation_revision() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    NEW.updated_at := greatest(clock_timestamp(), OLD.updated_at + interval '1 microsecond');
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.advance_invitation_revision() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER zz_advance_invitation_revision BEFORE UPDATE ON public.events
FOR EACH ROW EXECUTE FUNCTION public.advance_invitation_revision();

CREATE OR REPLACE FUNCTION public.archive_invitation(p_event_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_user_id uuid;
    v_event_id uuid;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
        USING ERRCODE = '42501';
    END IF;

    UPDATE public.events
    SET
        status = 'archived',
        updated_at = now()
    WHERE id = p_event_id
      AND owner_id = v_user_id
      AND status IN ('draft', 'published')
    RETURNING id INTO v_event_id;

    IF v_event_id IS NULL THEN
        RAISE EXCEPTION 'Invitation not found or cannot be archived'
        USING ERRCODE = 'P0002';
    END IF;

    RETURN v_event_id;
END;
$function$;

DROP FUNCTION IF EXISTS public.create_invitation_draft(text, jsonb, jsonb);
CREATE OR REPLACE FUNCTION public.create_invitation_draft(p_template_slug text, p_details jsonb, p_design jsonb, p_draft_id uuid DEFAULT NULL)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_user_id uuid;
    v_event_id uuid;
    v_template_version_id uuid;
    v_category text;
    v_session jsonb;
    v_sort_order integer := 0;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    IF p_draft_id IS NOT NULL THEN
        PERFORM pg_advisory_xact_lock(hashtextextended(p_draft_id::text, 0));
        SELECT id INTO v_event_id
        FROM public.events WHERE id = p_draft_id AND owner_id = v_user_id FOR UPDATE;
        IF FOUND THEN
            IF NOT EXISTS (SELECT 1 FROM public.events
                WHERE id = p_draft_id AND status = 'draft' AND updated_at = created_at) THEN
                RAISE EXCEPTION 'Draft already exists and has changed' USING ERRCODE = '40001';
            END IF;
            IF NOT EXISTS (SELECT 1 FROM public.invitation_versions
                WHERE event_id = p_draft_id AND status = 'draft' AND content = p_details
                  AND design = (p_design - 'coverImage' - 'backgroundImage')) THEN
                PERFORM public.update_invitation_draft(p_draft_id, p_details, p_design,
                    (SELECT updated_at FROM public.events WHERE id = p_draft_id));
            END IF;
            RETURN p_draft_id;
        END IF;
    END IF;

    IF jsonb_typeof(p_details) IS DISTINCT FROM 'object'
       OR jsonb_typeof(p_design) IS DISTINCT FROM 'object'
       OR pg_column_size(p_details) > 65536 OR pg_column_size(p_design) > 8192
       OR (p_details ? 'agenda' AND jsonb_typeof(p_details->'agenda') IS DISTINCT FROM 'array') THEN
        RAISE EXCEPTION 'Invalid invitation data' USING ERRCODE = '22023';
    END IF;
    IF jsonb_array_length(coalesce(p_details->'agenda', '[]'::jsonb)) > 20 THEN
        RAISE EXCEPTION 'Maximum 20 agenda sessions' USING ERRCODE = '22023';
    END IF;

    -- Find the selected template version
    SELECT tv.id, t.category
    INTO v_template_version_id, v_category
    FROM public.templates t
    JOIN public.template_versions tv
        ON tv.template_id = t.id
    WHERE t.slug = p_template_slug
      AND t.is_active = true
      AND t.is_premium = false
    ORDER BY tv.version DESC
    LIMIT 1;

    IF v_template_version_id IS NULL THEN
        RAISE EXCEPTION 'Template not available';
    END IF;

    -- Create the event
    INSERT INTO public.events (
        id,
        owner_id,
        template_version_id,
        category,
        title,
        host_name,
        event_date,
        event_time,
        venue,
        address,
        description,
        map_url,
        status,
        language,
        timezone
    )
    VALUES (
        coalesce(p_draft_id, gen_random_uuid()),
        v_user_id,
        v_template_version_id,
        v_category,
        COALESCE(
            NULLIF(p_details->>'title', ''),
            'Untitled Invitation'
        ),
        COALESCE(
            NULLIF(p_details->>'hostName', ''),
            'Host'
        ),
        NULLIF(p_details->>'date', '')::date,
        NULLIF(p_details->>'time', '')::time,
        NULLIF(p_details->>'venue', ''),
        NULLIF(p_details->>'address', ''),
        NULLIF(p_details->>'description', ''),
        NULLIF(p_details->>'mapUrl', ''),
        'draft',
        'en',
        'Asia/Kolkata'
    )
    RETURNING id INTO v_event_id;

    -- Save the invitation design and content
    INSERT INTO public.invitation_versions (
        event_id,
        template_version_id,
        version,
        status,
        content,
        design
    )
    VALUES (
        v_event_id,
        v_template_version_id,
        1,
        'draft',
        p_details,
        p_design
    );

    -- Save agenda sessions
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

    RETURN v_event_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.delete_invitation_draft(p_event_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_user_id uuid;
    v_deleted_id uuid;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    DELETE FROM public.events
    WHERE id = p_event_id
      AND owner_id = v_user_id
      AND status IN ('draft', 'archived')
    RETURNING id INTO v_deleted_id;

    IF v_deleted_id IS NULL THEN
        RAISE EXCEPTION 'Deletable invitation not found'
            USING ERRCODE = 'P0002';
    END IF;

    RETURN v_deleted_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.duplicate_invitation_draft(p_event_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE
    v_user_id uuid;
    v_title text;
    v_template_version_id uuid;
    v_template_slug text;
    v_content jsonb;
    v_design jsonb;
    v_details jsonb;
    v_new_event_id uuid;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
        USING ERRCODE = '42501';
    END IF;

    SELECT title, template_version_id
    INTO v_title, v_template_version_id
    FROM public.events
    WHERE id = p_event_id
      AND owner_id = v_user_id
      AND status = 'draft'
      AND published_at IS NULL
      AND published_version_id IS NULL;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Draft invitation not found'
        USING ERRCODE = 'P0002';
    END IF;

    SELECT content, design
    INTO v_content, v_design
    FROM public.invitation_versions
    WHERE event_id = p_event_id
      AND status = 'draft'
    ORDER BY version DESC
    LIMIT 1;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Draft version not found'
        USING ERRCODE = 'P0002';
    END IF;

    SELECT t.slug
    INTO v_template_slug
    FROM public.templates t
    JOIN public.template_versions tv
        ON tv.template_id = t.id
    WHERE tv.id = v_template_version_id
      AND t.is_active = true
      AND t.is_premium = false;

    IF v_template_slug IS NULL THEN
        RAISE EXCEPTION 'Template is unavailable'
        USING ERRCODE = '22023';
    END IF;

    v_details := jsonb_set(
        v_content,
        '{title}',
        to_jsonb(left(v_title, 93) || ' (Copy)'),
        true
    );

    v_new_event_id := public.create_invitation_draft(
        v_template_slug,
        v_details,
        v_design - 'coverMediaId' - 'backgroundMediaId'
    );

    RETURN v_new_event_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.restore_invitation(p_event_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_user_id uuid;
    v_event_id uuid;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
        USING ERRCODE = '42501';
    END IF;

    UPDATE public.events
    SET
        status = 'draft',
        published_version_id = NULL,
        published_at = NULL,
        updated_at = now()
    WHERE id = p_event_id
      AND owner_id = v_user_id
      AND status = 'archived'
    RETURNING id INTO v_event_id;

    IF v_event_id IS NULL THEN
        RAISE EXCEPTION 'Invitation not found or cannot be restored'
        USING ERRCODE = 'P0002';
    END IF;

    RETURN v_event_id;
END;
$function$;

DROP FUNCTION IF EXISTS public.update_invitation_draft(uuid, jsonb, jsonb);
CREATE OR REPLACE FUNCTION public.update_invitation_draft(p_event_id uuid, p_details jsonb, p_design jsonb, p_expected_updated_at timestamptz)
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
      AND status = 'draft'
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
        event_date = NULLIF(
            p_details->>'date', ''
        )::date,
        event_time = NULLIF(
            p_details->>'time', ''
        )::time,
        venue = NULLIF(p_details->>'venue', ''),
        address = NULLIF(p_details->>'address', ''),
        description = NULLIF(
            p_details->>'description', ''
        ),
        map_url = NULLIF(p_details->>'mapUrl', ''),
        updated_at = now()
    WHERE id = v_event_id
      AND owner_id = v_user_id
      AND status = 'draft'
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

CREATE FUNCTION public.set_invitation_publication(p_event_id uuid, p_publish boolean)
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
    IF p_publish IS TRUE AND event_record.status = 'draft' THEN
        SELECT * INTO draft_record FROM public.invitation_versions
        WHERE event_id = p_event_id AND status = 'draft' ORDER BY version DESC LIMIT 1;
        IF NOT FOUND OR event_record.event_date IS NULL OR event_record.event_time IS NULL
            OR coalesce(btrim(draft_record.content->>'title'), '') = ''
            OR coalesce(btrim(draft_record.content->>'hostName'), '') = '' THEN
            RAISE EXCEPTION 'Complete the title, host, date and time before publishing' USING ERRCODE = '22023';
        END IF;
        IF EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(draft_record.content->'agenda', '[]'::jsonb)) item
            WHERE coalesce(btrim(item->>'title'), '') = '' OR coalesce(item->>'date', '') = ''
                OR coalesce(item->>'time', '') = '') THEN
            RAISE EXCEPTION 'Complete or remove unfinished agenda entries before publishing' USING ERRCODE = '22023';
        END IF;
        INSERT INTO public.invitation_versions (event_id, template_version_id, version, status, content, design)
        SELECT p_event_id, draft_record.template_version_id, max(version) + 1, 'published', draft_record.content, draft_record.design
        FROM public.invitation_versions WHERE event_id = p_event_id
        RETURNING id INTO published_id;
        UPDATE public.events SET status = 'published', published_version_id = published_id, published_at = now()
        WHERE id = p_event_id;
    ELSIF p_publish IS FALSE AND event_record.status = 'published' THEN
        UPDATE public.events SET status = 'draft', published_version_id = NULL, published_at = NULL
        WHERE id = p_event_id;
    ELSIF (p_publish IS TRUE AND event_record.status = 'published')
       OR (p_publish IS FALSE AND event_record.status = 'draft') THEN
        RETURN p_event_id;
    ELSE
        RAISE EXCEPTION 'Invitation status does not allow publication changes' USING ERRCODE = '22023';
    END IF;
    RETURN p_event_id;
END;
$$;

CREATE FUNCTION public.get_public_invitation(p_token text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT jsonb_build_object('id', e.id, 'templateId', t.slug, 'details', v.content, 'design', v.design)
    FROM public.events e
    JOIN public.invitation_versions v ON v.event_id = e.id AND v.id = e.published_version_id
    JOIN public.template_versions tv ON tv.id = v.template_version_id
    JOIN public.templates t ON t.id = tv.template_id
    WHERE e.public_token = p_token AND e.status = 'published' AND e.pin_hash IS NULL
$$;

CREATE FUNCTION public.get_invitation_share_token(p_event_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT public_token FROM public.events
    WHERE id = p_event_id AND owner_id = auth.uid() AND status = 'published'
$$;

REVOKE ALL ON FUNCTION public.get_public_invitation(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_invitation(text) TO anon, authenticated;

DO $$
DECLARE
    signature text;
BEGIN
    FOREACH signature IN ARRAY ARRAY[
        'archive_invitation(uuid)', 'restore_invitation(uuid)', 'duplicate_invitation_draft(uuid)',
        'create_invitation_draft(text,jsonb,jsonb,uuid)', 'delete_invitation_draft(uuid)',
        'update_invitation_draft(uuid,jsonb,jsonb,timestamptz)', 'set_invitation_publication(uuid,boolean)',
        'get_invitation_share_token(uuid)'
    ] LOOP
        EXECUTE 'REVOKE ALL ON FUNCTION public.' || signature || ' FROM PUBLIC, anon, authenticated';
        EXECUTE 'GRANT EXECUTE ON FUNCTION public.' || signature || ' TO authenticated';
    END LOOP;
END;
$$;

REVOKE ALL ON public.events, public.event_sessions, public.invitation_versions FROM anon, authenticated;
GRANT SELECT (id, owner_id, template_version_id, title, host_name, category, description, event_date, event_time,
    timezone, venue, address, map_url, language, status, published_at, published_version_id, created_at, updated_at)
    ON public.events TO authenticated;
GRANT SELECT ON public.event_sessions, public.invitation_versions TO authenticated;
CREATE POLICY workflow_read_events ON public.events FOR SELECT TO authenticated
USING (owner_id = (SELECT auth.uid()));
CREATE POLICY workflow_read_sessions ON public.event_sessions FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.owner_id = (SELECT auth.uid())));
CREATE POLICY workflow_read_versions ON public.invitation_versions FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.owner_id = (SELECT auth.uid())));
CREATE FUNCTION public.ensure_draft_on_restore() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF OLD.published_version_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.invitation_versions WHERE event_id = NEW.id AND status = 'draft'
    ) THEN
        INSERT INTO public.invitation_versions(event_id, template_version_id, version, status, content, design)
        SELECT source.event_id, source.template_version_id,
            (SELECT max(version) + 1 FROM public.invitation_versions WHERE event_id = NEW.id),
            'draft', source.content, source.design
        FROM public.invitation_versions source WHERE source.id = OLD.published_version_id AND source.event_id = NEW.id;
    END IF;
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.ensure_draft_on_restore() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER ensure_draft_on_restore BEFORE UPDATE OF status ON public.events
FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'draft')
EXECUTE FUNCTION public.ensure_draft_on_restore();

CREATE INDEX IF NOT EXISTS events_owner_updated_at_idx ON public.events (owner_id, updated_at DESC);

COMMIT;
