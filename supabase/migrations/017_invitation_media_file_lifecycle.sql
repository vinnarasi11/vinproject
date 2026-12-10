BEGIN;

-- A duplicate has its own media IDs. Copies owned by the same customer can share the immutable file.
ALTER TABLE public.media_assets DROP CONSTRAINT media_assets_storage_path_key;
CREATE UNIQUE INDEX media_assets_event_path_idx ON public.media_assets(event_id, storage_path);
CREATE INDEX media_assets_storage_path_idx ON public.media_assets(bucket_name, storage_path);

CREATE TABLE public.invitation_media_files (
    storage_path text PRIMARY KEY,
    reference_count integer NOT NULL CHECK (reference_count >= 0)
);
ALTER TABLE public.invitation_media_files ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.invitation_media_files FROM PUBLIC, anon, authenticated;

INSERT INTO public.invitation_media_files
SELECT storage_path, count(*) FROM public.media_assets
WHERE bucket_name = 'invitation-media' GROUP BY storage_path;

CREATE FUNCTION public.register_invitation_media_file() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    references_remaining integer;
BEGIN
    IF NEW.bucket_name <> 'invitation-media' THEN RETURN NEW; END IF;
    INSERT INTO public.invitation_media_files VALUES (NEW.storage_path, 1)
    ON CONFLICT (storage_path) DO UPDATE SET reference_count = invitation_media_files.reference_count + 1
        WHERE invitation_media_files.reference_count > 0
    RETURNING reference_count INTO references_remaining;
    IF references_remaining IS NULL THEN
        RAISE EXCEPTION 'Image file is pending cleanup' USING ERRCODE = '22023';
    END IF;
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.register_invitation_media_file() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER register_invitation_media_file BEFORE INSERT ON public.media_assets
FOR EACH ROW EXECUTE FUNCTION public.register_invitation_media_file();

CREATE OR REPLACE FUNCTION public.queue_invitation_media_cleanup() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    references_remaining integer;
BEGIN
    IF OLD.bucket_name = 'invitation-media' THEN
        UPDATE public.invitation_media_files SET reference_count = reference_count - 1
        WHERE storage_path = OLD.storage_path RETURNING reference_count INTO references_remaining;
        IF references_remaining = 0 THEN
            INSERT INTO public.invitation_media_cleanup VALUES (OLD.bucket_name, OLD.storage_path)
            ON CONFLICT DO NOTHING;
        END IF;
    END IF;
    RETURN OLD;
END;
$$;

-- The zero-reference row prevents a late metadata registration from racing cleanup.
INSERT INTO public.invitation_media_files SELECT storage_path, 0
FROM public.invitation_media_cleanup WHERE bucket_name = 'invitation-media'
ON CONFLICT DO NOTHING;

CREATE FUNCTION public.queue_abandoned_invitation_uploads() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    target_event uuid;
BEGIN
    FOR target_event IN
        SELECT e.id FROM public.events e
        WHERE EXISTS (SELECT 1 FROM public.media_assets m WHERE m.event_id = e.id
            AND m.bucket_name = 'invitation-media' AND m.created_at < now() - interval '1 day'
            AND NOT EXISTS (SELECT 1 FROM public.invitation_versions v WHERE v.event_id = e.id
                AND public.invitation_design_uses_media(v.design, m.id)))
        ORDER BY e.id LIMIT 25 FOR UPDATE OF e SKIP LOCKED
    LOOP
        DELETE FROM public.media_assets m WHERE m.event_id = target_event
            AND m.bucket_name = 'invitation-media' AND m.created_at < now() - interval '1 day'
            AND NOT EXISTS (SELECT 1 FROM public.invitation_versions v WHERE v.event_id = target_event
                AND public.invitation_design_uses_media(v.design, m.id));
    END LOOP;
    WITH candidates AS (
        SELECT o.name FROM storage.objects o
        WHERE o.bucket_id = 'invitation-media' AND o.created_at < now() - interval '1 day'
          AND NOT EXISTS (SELECT 1 FROM public.invitation_media_files f WHERE f.storage_path = o.name)
        ORDER BY o.created_at LIMIT 100
    ), reserved AS (
        INSERT INTO public.invitation_media_files SELECT name, 0 FROM candidates
        ON CONFLICT DO NOTHING RETURNING storage_path
    )
    INSERT INTO public.invitation_media_cleanup SELECT 'invitation-media', storage_path FROM reserved
    ON CONFLICT DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION public.queue_abandoned_invitation_uploads() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.queue_abandoned_invitation_uploads() TO service_role;

CREATE FUNCTION public.complete_invitation_media_cleanup(p_paths text[]) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    DELETE FROM public.invitation_media_cleanup q WHERE q.bucket_name = 'invitation-media'
        AND q.storage_path = ANY(p_paths)
        AND NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = q.bucket_name AND o.name = q.storage_path);
END;
$$;
REVOKE ALL ON FUNCTION public.complete_invitation_media_cleanup(text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_invitation_media_cleanup(text[]) TO service_role;

CREATE FUNCTION public.invitation_media_path_available(p_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT NOT EXISTS (SELECT 1 FROM public.invitation_media_files WHERE storage_path = p_path)
$$;
REVOKE ALL ON FUNCTION public.invitation_media_path_available(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invitation_media_path_available(text) TO authenticated;
ALTER POLICY invitation_media_insert ON storage.objects WITH CHECK (
    bucket_id = 'invitation-media' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND public.invitation_media_path_available(name)
    AND EXISTS (SELECT 1 FROM public.events e WHERE e.id::text = (storage.foldername(name))[2]
        AND e.owner_id = (SELECT auth.uid()) AND e.status IN ('draft','published')));
DROP POLICY invitation_media_delete ON storage.objects;

CREATE OR REPLACE FUNCTION public.duplicate_invitation_draft(p_event_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    customer_id uuid := auth.uid();
    source_event public.events%ROWTYPE;
    source_version public.invitation_versions%ROWTYPE;
    asset public.media_assets%ROWTYPE;
    copy_id uuid;
    copy_title text;
    copy_design jsonb;
    new_media_id uuid;
    gallery jsonb := '[]'::jsonb;
    source_media_id text;
BEGIN
    SELECT * INTO source_event FROM public.events
    WHERE id = p_event_id AND owner_id = customer_id AND status = 'draft' FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Draft invitation not found' USING ERRCODE = 'P0002'; END IF;
    SELECT * INTO source_version FROM public.invitation_versions
    WHERE event_id = p_event_id AND status = 'draft' ORDER BY version DESC LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'Draft version not found' USING ERRCODE = 'P0002'; END IF;

    copy_title := left(source_event.title, 93) || ' (Copy)';
    INSERT INTO public.events (
        owner_id, template_version_id, category, title, host_name, description, event_date,
        event_time, timezone, venue, address, map_url, language
    ) VALUES (
        customer_id, source_version.template_version_id, source_event.category, copy_title,
        source_event.host_name, source_event.description, source_event.event_date, source_event.event_time,
        source_event.timezone, source_event.venue, source_event.address, source_event.map_url, source_event.language
    ) RETURNING id INTO copy_id;

    copy_design := source_version.design - 'coverMediaId' - 'backgroundMediaId' - 'galleryMediaIds';
    FOR source_media_id IN
        SELECT source_version.design->>'coverMediaId'
        UNION ALL SELECT source_version.design->>'backgroundMediaId'
        UNION ALL SELECT value FROM jsonb_array_elements_text(coalesce(source_version.design->'galleryMediaIds','[]'::jsonb))
    LOOP
        IF source_media_id IS NULL THEN CONTINUE; END IF;
        SELECT * INTO STRICT asset FROM public.media_assets WHERE event_id = p_event_id AND id = source_media_id::uuid;
        INSERT INTO public.media_assets(event_id, file_name, storage_path, bucket_name, media_type, purpose, mime_type, file_size)
        VALUES (copy_id, asset.file_name, asset.storage_path, asset.bucket_name, asset.media_type, asset.purpose, asset.mime_type, asset.file_size)
        RETURNING id INTO new_media_id;
        IF asset.purpose = 'gallery' THEN
            gallery := gallery || jsonb_build_array(new_media_id);
        ELSE
            copy_design := jsonb_set(copy_design, ARRAY[asset.purpose || 'MediaId'], to_jsonb(new_media_id));
        END IF;
    END LOOP;
    IF jsonb_array_length(gallery) > 0 THEN
        copy_design := jsonb_set(copy_design, '{galleryMediaIds}', gallery);
    END IF;
    INSERT INTO public.invitation_versions(event_id, template_version_id, version, status, content, design)
    VALUES (copy_id, source_version.template_version_id, 1, 'draft',
        jsonb_set(source_version.content, '{title}', to_jsonb(copy_title)), copy_design);

    INSERT INTO public.event_sessions (
        event_id, title, description, session_date, start_time, end_time, venue, address, map_url, sort_order
    )
    SELECT copy_id, title, description, session_date, start_time, end_time, venue, address, map_url, sort_order
    FROM public.event_sessions WHERE event_id = source_event.id;
    RETURN copy_id;
END;
$$;
COMMIT;
