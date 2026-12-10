BEGIN;

CREATE TABLE public.invitation_media_cleanup (
    bucket_name text NOT NULL,
    storage_path text NOT NULL,
    PRIMARY KEY (bucket_name, storage_path)
);
ALTER TABLE public.invitation_media_cleanup ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.invitation_media_cleanup FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.invitation_media_cleanup TO service_role;

CREATE FUNCTION public.queue_invitation_media_cleanup() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF OLD.bucket_name = 'invitation-media' THEN
        INSERT INTO public.invitation_media_cleanup VALUES (OLD.bucket_name, OLD.storage_path)
        ON CONFLICT DO NOTHING;
    END IF;
    RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION public.queue_invitation_media_cleanup() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER queue_invitation_media_cleanup AFTER DELETE ON public.media_assets
FOR EACH ROW EXECUTE FUNCTION public.queue_invitation_media_cleanup();

CREATE FUNCTION public.validate_invitation_media() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    purpose_key text;
    asset_id text;
BEGIN
    FOREACH purpose_key IN ARRAY ARRAY['cover', 'background'] LOOP
        asset_id := nullif(NEW.design->>(purpose_key || 'MediaId'), '');
        IF asset_id IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM public.media_assets m
            WHERE m.id::text = asset_id AND m.event_id = NEW.event_id
                AND m.purpose = purpose_key AND m.bucket_name = 'invitation-media' AND m.media_type = 'image'
        ) THEN
            RAISE EXCEPTION 'Image does not belong to this invitation' USING ERRCODE = '22023';
        END IF;
    END LOOP;
    NEW.design := NEW.design - 'coverImage' - 'backgroundImage';
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_invitation_media() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER validate_invitation_media BEFORE INSERT OR UPDATE OF design ON public.invitation_versions
FOR EACH ROW EXECUTE FUNCTION public.validate_invitation_media();

CREATE FUNCTION public.remove_invitation_media(p_event_id uuid, p_media_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    asset_path text;
BEGIN
    PERFORM id FROM public.events WHERE id = p_event_id AND owner_id = auth.uid() AND status = 'draft' FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Editable invitation unavailable' USING ERRCODE = 'P0002';
    END IF;
    IF EXISTS (SELECT 1 FROM public.invitation_versions WHERE event_id = p_event_id
        AND status = 'draft' AND p_media_id::text IN (design->>'coverMediaId', design->>'backgroundMediaId')) THEN
        RAISE EXCEPTION 'Save the draft without this image first' USING ERRCODE = '22023';
    END IF;
    DELETE FROM public.media_assets WHERE event_id = p_event_id AND id = p_media_id AND bucket_name = 'invitation-media'
    RETURNING storage_path INTO asset_path;
    RETURN asset_path;
END;
$$;

CREATE FUNCTION public.get_public_invitation_media(p_token text, p_media_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT m.storage_path
    FROM public.events e
    JOIN public.invitation_versions v ON v.event_id = e.id AND v.id = e.published_version_id
    JOIN public.media_assets m ON m.event_id = e.id
    WHERE e.public_token = p_token AND e.status = 'published' AND e.pin_hash IS NULL
        AND m.id = p_media_id AND m.bucket_name = 'invitation-media' AND m.media_type = 'image'
        AND m.id::text IN (v.design->>'coverMediaId', v.design->>'backgroundMediaId')
$$;

REVOKE ALL ON FUNCTION public.remove_invitation_media(uuid,uuid), public.get_public_invitation_media(text,uuid)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.remove_invitation_media(uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_invitation_media(text,uuid) TO anon, authenticated;
REVOKE DELETE ON public.media_assets FROM authenticated, anon;
CREATE FUNCTION public.prune_replaced_invitation_media() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    DELETE FROM public.media_assets m
    WHERE m.event_id = NEW.event_id AND m.bucket_name = 'invitation-media'
        AND m.id::text IN (OLD.design->>'coverMediaId', OLD.design->>'backgroundMediaId')
        AND NOT EXISTS (
            SELECT 1 FROM public.invitation_versions v JOIN public.events e ON e.id = v.event_id
            WHERE v.event_id = NEW.event_id AND (v.status = 'draft' OR v.id = e.published_version_id)
                AND m.id::text IN (v.design->>'coverMediaId', v.design->>'backgroundMediaId')
        );
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.prune_replaced_invitation_media() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER prune_replaced_invitation_media AFTER UPDATE OF design ON public.invitation_versions
FOR EACH ROW WHEN (OLD.design IS DISTINCT FROM NEW.design)
EXECUTE FUNCTION public.prune_replaced_invitation_media();

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('invitation-media', 'invitation-media', false, 5242880, ARRAY['image/webp'])
ON CONFLICT (id) DO NOTHING;

GRANT SELECT, INSERT ON public.media_assets TO authenticated;
CREATE POLICY workflow_read_media ON public.media_assets FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.owner_id = (SELECT auth.uid())));
CREATE POLICY workflow_create_media ON public.media_assets FOR INSERT TO authenticated
WITH CHECK (bucket_name = 'invitation-media' AND media_type = 'image' AND mime_type = 'image/webp'
    AND (storage.foldername(storage_path))[1] = (SELECT auth.uid())::text
    AND (storage.foldername(storage_path))[2] = event_id::text
    AND (storage.foldername(storage_path))[3] = purpose
    AND EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = bucket_name AND o.name = storage_path)
    AND EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.owner_id = (SELECT auth.uid()) AND e.status = 'draft'));
DROP POLICY IF EXISTS media_assets_insert_own ON public.media_assets;
DROP POLICY IF EXISTS invitation_media_insert ON storage.objects;
CREATE POLICY invitation_media_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'invitation-media' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (SELECT 1 FROM public.events e WHERE e.id::text = (storage.foldername(name))[2]
        AND e.owner_id = (SELECT auth.uid()) AND e.status = 'draft'));
DROP POLICY IF EXISTS invitation_media_select ON storage.objects;
CREATE POLICY invitation_media_select ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'invitation-media' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
DROP POLICY IF EXISTS invitation_media_delete ON storage.objects;
CREATE POLICY invitation_media_delete ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'invitation-media' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND NOT EXISTS (SELECT 1 FROM public.media_assets m WHERE m.bucket_name = bucket_id AND m.storage_path = name));

COMMIT;
