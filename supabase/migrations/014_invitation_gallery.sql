BEGIN;

CREATE FUNCTION public.invitation_design_uses_media(design jsonb, media_id uuid)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
    SELECT coalesce(media_id::text IN (design->>'coverMediaId', design->>'backgroundMediaId'), false)
        OR coalesce((design->'galleryMediaIds') ? media_id::text, false)
$$;

CREATE OR REPLACE FUNCTION public.validate_invitation_media() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    selection record;
    gallery jsonb := coalesce(NEW.design->'galleryMediaIds','[]'::jsonb);
BEGIN
    IF jsonb_typeof(gallery) <> 'array' THEN
        RAISE EXCEPTION 'Invalid gallery' USING ERRCODE = '22023';
    END IF;
    IF jsonb_array_length(gallery) > 12 OR EXISTS (
        SELECT 1 FROM jsonb_array_elements(gallery) item GROUP BY item
        HAVING count(*) > 1 OR jsonb_typeof(item) <> 'string'
    ) THEN
        RAISE EXCEPTION 'Choose up to 12 different gallery images' USING ERRCODE = '22023';
    END IF;
    FOR selection IN SELECT * FROM (VALUES ('cover', NEW.design->>'coverMediaId'),
        ('background', NEW.design->>'backgroundMediaId')) chosen(purpose,asset_id)
        UNION ALL SELECT 'gallery', value FROM jsonb_array_elements_text(gallery)
    LOOP
        IF selection.asset_id IS NULL THEN CONTINUE; END IF;
        IF NOT EXISTS (SELECT 1 FROM public.media_assets m WHERE m.id = selection.asset_id::uuid AND m.id::text = selection.asset_id
            AND m.event_id = NEW.event_id AND m.purpose = selection.purpose
            AND m.bucket_name = 'invitation-media' AND m.media_type = 'image') THEN
            RAISE EXCEPTION 'Image does not belong to this invitation' USING ERRCODE = '22023';
        END IF;
    END LOOP;
    NEW.design := NEW.design - 'coverImage' - 'backgroundImage';
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prune_replaced_invitation_media() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    DELETE FROM public.media_assets m
    WHERE m.event_id = NEW.event_id AND m.bucket_name = 'invitation-media'
        AND public.invitation_design_uses_media(OLD.design, m.id)
        AND NOT EXISTS (SELECT 1 FROM public.invitation_versions v
            WHERE v.event_id = NEW.event_id AND public.invitation_design_uses_media(v.design, m.id));
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_invitation_media(p_event_id uuid, p_media_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    asset_path text;
BEGIN
    PERFORM id FROM public.events WHERE id = p_event_id AND owner_id = auth.uid() AND status IN ('draft','published') FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Editable invitation unavailable' USING ERRCODE = 'P0002';
    END IF;
    IF EXISTS (SELECT 1 FROM public.invitation_versions WHERE event_id = p_event_id
        AND public.invitation_design_uses_media(design, p_media_id)) THEN
        RAISE EXCEPTION 'An invitation version still uses this image' USING ERRCODE = '22023';
    END IF;
    DELETE FROM public.media_assets WHERE event_id = p_event_id AND id = p_media_id AND bucket_name = 'invitation-media'
    RETURNING storage_path INTO asset_path;
    RETURN asset_path;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_public_invitation_media(p_token text, p_media_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT m.storage_path FROM public.events e
    JOIN public.invitation_versions v ON v.event_id = e.id AND v.id = e.published_version_id
    JOIN public.media_assets m ON m.event_id = e.id
    WHERE e.public_token = p_token AND e.status = 'published' AND e.pin_hash IS NULL
        AND m.id = p_media_id AND m.bucket_name = 'invitation-media' AND m.media_type = 'image'
        AND public.invitation_design_uses_media(v.design, m.id)
$$;

COMMIT;
