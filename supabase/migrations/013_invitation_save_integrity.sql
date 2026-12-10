BEGIN;

CREATE FUNCTION public.validate_draft_payload(details jsonb, design jsonb) RETURNS void
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
    field text;
    max_length integer;
    session jsonb;
BEGIN
    IF jsonb_typeof(details) IS DISTINCT FROM 'object'
        OR jsonb_typeof(design) IS DISTINCT FROM 'object'
        OR octet_length(details::text) > 65536 OR octet_length(design::text) > 8192
    THEN
        RAISE EXCEPTION 'Invalid invitation data' USING ERRCODE = '22023';
    END IF;
    FOR field, max_length IN SELECT * FROM (VALUES ('title',100), ('hostName',100),
        ('date',10), ('time',5), ('venue',200), ('address',500), ('description',1000), ('mapUrl',2048)) rules LOOP
        IF jsonb_typeof(details->field) IS DISTINCT FROM 'string' OR length(details->>field) > max_length THEN
            RAISE EXCEPTION 'Invalid invitation field: %', field USING ERRCODE = '22023';
        END IF;
    END LOOP;
    IF details->>'date' !~ '^(|[0-9]{4}-[0-9]{2}-[0-9]{2})$'
        OR details->>'time' !~ '^(|([01][0-9]|2[0-3]):[0-5][0-9])$'
        OR details->>'mapUrl' !~ '^(|https://[^[:space:]/?#]+[^[:space:]]*)$'
        OR coalesce(design->>'fontFamily','') NOT IN ('serif','sans-serif')
        OR jsonb_typeof(design->'welcomeMessage') IS DISTINCT FROM 'string'
        OR length(design->>'welcomeMessage') > 500
        OR (design ? 'animation' AND coalesce(design->>'animation','') NOT IN ('none','fade','slide','zoom'))
        OR (design ? 'showCountdown' AND jsonb_typeof(design->'showCountdown') IS DISTINCT FROM 'boolean')
    THEN
        RAISE EXCEPTION 'Invalid invitation format' USING ERRCODE = '22023';
    END IF;
    FOREACH field IN ARRAY ARRAY['backgroundColor','primaryColor','textColor'] LOOP
        IF coalesce(design->>field,'') !~ '^#[0-9a-fA-F]{6}$' THEN
            RAISE EXCEPTION 'Invalid invitation color' USING ERRCODE = '22023';
        END IF;
    END LOOP;
    IF details ? 'agenda' AND jsonb_typeof(details->'agenda') IS DISTINCT FROM 'array' THEN
        RAISE EXCEPTION 'Invalid agenda' USING ERRCODE = '22023';
    END IF;
    IF jsonb_array_length(coalesce(details->'agenda','[]'::jsonb)) > 20 THEN
        RAISE EXCEPTION 'Too many agenda entries' USING ERRCODE = '22023';
    END IF;
    FOR session IN SELECT * FROM jsonb_array_elements(coalesce(details->'agenda','[]'::jsonb)) LOOP
        FOR field, max_length IN SELECT * FROM (VALUES ('id',36), ('title',100), ('date',10),
            ('time',5), ('venue',200), ('description',500)) rules LOOP
            IF jsonb_typeof(session->field) IS DISTINCT FROM 'string' OR length(session->>field) > max_length THEN
                RAISE EXCEPTION 'Invalid agenda field: %', field USING ERRCODE = '22023';
            END IF;
        END LOOP;
        IF session->>'id' !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            OR session->>'date' !~ '^(|[0-9]{4}-[0-9]{2}-[0-9]{2})$'
            OR session->>'time' !~ '^(|([01][0-9]|2[0-3]):[0-5][0-9])$' THEN
            RAISE EXCEPTION 'Invalid agenda format' USING ERRCODE = '22023';
        END IF;
    END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_draft_payload(jsonb,jsonb) FROM PUBLIC, anon, authenticated;

CREATE TABLE public.invitation_save_receipts (
    event_id uuid PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
    previous_revision timestamptz NOT NULL,
    saved_revision timestamptz NOT NULL
);
ALTER TABLE public.invitation_save_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.invitation_save_receipts FROM PUBLIC, anon, authenticated;

ALTER FUNCTION public.update_invitation_draft(uuid,jsonb,jsonb,timestamptz) RENAME TO write_invitation_draft;
REVOKE ALL ON FUNCTION public.write_invitation_draft(uuid,jsonb,jsonb,timestamptz) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.update_invitation_draft(p_event_id uuid, p_details jsonb, p_design jsonb, p_expected_updated_at timestamptz)
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    revision timestamptz;
BEGIN
    PERFORM public.validate_draft_payload(p_details,p_design);
    SELECT updated_at INTO revision FROM public.events
    WHERE id = p_event_id AND owner_id = auth.uid() AND status = 'draft' FOR UPDATE;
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

ALTER FUNCTION public.create_invitation_draft(text,jsonb,jsonb,uuid) RENAME TO insert_invitation_draft;
REVOKE ALL ON FUNCTION public.insert_invitation_draft(text,jsonb,jsonb,uuid) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.save_new_invitation(p_template_slug text, p_details jsonb, p_design jsonb, p_draft_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    event_record public.events%ROWTYPE;
    draft_id uuid := coalesce(p_draft_id, gen_random_uuid());
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
    END IF;
    PERFORM public.validate_draft_payload(p_details,p_design);
    PERFORM pg_advisory_xact_lock(hashtextextended(draft_id::text, 0));
    SELECT * INTO event_record FROM public.events WHERE id = draft_id FOR UPDATE;
    IF FOUND THEN
        IF event_record.owner_id <> auth.uid() OR event_record.status <> 'draft'
            OR event_record.updated_at <> event_record.created_at
            OR NOT EXISTS (SELECT 1 FROM public.invitation_versions v
                JOIN public.template_versions tv ON tv.id = v.template_version_id
                JOIN public.templates t ON t.id = tv.template_id
                WHERE v.event_id = draft_id AND v.status = 'draft' AND t.slug = p_template_slug
                AND v.content = p_details AND v.design = (p_design - 'coverImage' - 'backgroundImage')) THEN
            RAISE EXCEPTION 'Draft already exists or has changed' USING ERRCODE = '40001';
        END IF;
    ELSE
        IF NOT EXISTS (SELECT 1 FROM public.templates WHERE slug = p_template_slug AND is_active AND NOT is_premium) THEN
            RAISE EXCEPTION 'Template not available' USING ERRCODE = '22023';
        END IF;
        PERFORM public.insert_invitation_draft(p_template_slug,p_details,p_design,draft_id);
        SELECT * INTO STRICT event_record FROM public.events WHERE id = draft_id;
    END IF;
    RETURN jsonb_build_object('id', draft_id, 'status', 'draft', 'updatedAt', event_record.updated_at);
END;
$$;

CREATE FUNCTION public.create_invitation_draft(p_template_slug text, p_details jsonb, p_design jsonb, p_draft_id uuid DEFAULT NULL)
RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
    SELECT (public.save_new_invitation(p_template_slug,p_details,p_design,p_draft_id)->>'id')::uuid
$$;

REVOKE ALL ON FUNCTION public.update_invitation_draft(uuid,jsonb,jsonb,timestamptz),
    public.create_invitation_draft(text,jsonb,jsonb,uuid), public.save_new_invitation(text,jsonb,jsonb,uuid)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_invitation_draft(uuid,jsonb,jsonb,timestamptz),
    public.create_invitation_draft(text,jsonb,jsonb,uuid), public.save_new_invitation(text,jsonb,jsonb,uuid)
    TO authenticated;

CREATE INDEX events_owner_revision_id_idx ON public.events(owner_id, updated_at DESC, id DESC);
COMMIT;
