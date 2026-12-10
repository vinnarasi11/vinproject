-- Run only against a disposable, freshly migrated test database.
BEGIN;

DO $$
<<fixture>>
DECLARE
    owner_id uuid := gen_random_uuid();
    other_id uuid := gen_random_uuid();
    draft_id uuid := gen_random_uuid();
    cover_id uuid := gen_random_uuid();
    gallery_id uuid := gen_random_uuid();
    cover_path text := owner_id || '/' || draft_id || '/cover/test.webp';
    gallery_path text := owner_id || '/' || draft_id || '/gallery/test.webp';
    details jsonb := '{"title":"Test invitation","hostName":"Host","date":"2027-01-01","time":"10:00","venue":"","address":"","description":"","mapUrl":""}';
    design jsonb := '{"backgroundColor":"#ffffff","primaryColor":"#abcdef","textColor":"#111111","fontFamily":"serif","welcomeMessage":""}';
    creation jsonb;
    revision timestamptz;
    saved_revision timestamptz;
    copy_id uuid;
    copy_cover uuid;
    share_token text;
    guest_token text;
    new_link text;
    orphan_path text := owner_id || '/' || draft_id || '/gallery/orphan.webp';
    cursor_id uuid;
    cursor_revision timestamptz;
    loaded_count integer;
    plan_line text;
BEGIN
    INSERT INTO auth.users(id, email, raw_user_meta_data) VALUES
        (owner_id, owner_id || '@example.test', '{}'::jsonb),
        (other_id, other_id || '@example.test', '{}'::jsonb);
    PERFORM set_config('request.jwt.claim.sub', owner_id::text, true);
    IF has_function_privilege('anon','public.save_new_invitation(text,jsonb,jsonb,uuid)','EXECUTE')
       OR has_function_privilege('authenticated','public.write_invitation_draft(uuid,jsonb,jsonb,timestamptz)','EXECUTE') THEN
        RAISE EXCEPTION 'Private write RPC is callable';
    END IF;
    creation := public.save_new_invitation('lavender-dreams',details,design,draft_id);
    revision := (creation->>'updatedAt')::timestamptz;
    IF creation <> public.save_new_invitation('lavender-dreams',details,design,draft_id) THEN
        RAISE EXCEPTION 'Create replay returned a different draft';
    END IF;
    BEGIN
        PERFORM public.save_new_invitation('lavender-dreams',details || '{"title":"Other"}',design,draft_id);
        RAISE EXCEPTION 'Divergent create replay overwrote draft';
    EXCEPTION WHEN serialization_failure THEN NULL;
    END;
    BEGIN
        PERFORM public.update_invitation_draft(draft_id, details || '{"mapUrl":"javascript:alert(1)"}',design,revision);
        RAISE EXCEPTION 'Invalid direct RPC input accepted';
    EXCEPTION WHEN invalid_parameter_value THEN NULL;
    END;
    PERFORM set_config('request.jwt.claim.sub', other_id::text, true);
    BEGIN
        PERFORM public.update_invitation_draft(draft_id,details,design,revision);
        RAISE EXCEPTION 'Cross-customer edit allowed';
    EXCEPTION WHEN no_data_found THEN NULL;
    END;
    PERFORM set_config('request.jwt.claim.sub', owner_id::text, true);

    INSERT INTO storage.objects(bucket_id, name) VALUES ('invitation-media',cover_path), ('invitation-media',gallery_path);
    INSERT INTO public.media_assets(id,event_id,file_name,storage_path,media_type,purpose,mime_type)
        VALUES (cover_id,draft_id,'cover.webp',cover_path,'image','cover','image/webp'),
               (gallery_id,draft_id,'gallery.webp',gallery_path,'image','gallery','image/webp');
    INSERT INTO storage.objects(bucket_id, name, created_at)
    VALUES ('invitation-media',orphan_path,now() - interval '2 days');
    PERFORM public.queue_abandoned_invitation_uploads();
    IF NOT EXISTS (SELECT 1 FROM public.invitation_media_cleanup WHERE storage_path = orphan_path) THEN
        RAISE EXCEPTION 'Abandoned storage upload was not queued';
    END IF;
    PERFORM public.complete_invitation_media_cleanup(ARRAY[orphan_path]);
    IF NOT EXISTS (SELECT 1 FROM public.invitation_media_cleanup WHERE storage_path = orphan_path) THEN
        RAISE EXCEPTION 'Cleanup reported success before the object was removed';
    END IF;
    design := design || jsonb_build_object('coverMediaId',cover_id,'galleryMediaIds',jsonb_build_array(gallery_id));
    saved_revision := public.update_invitation_draft(draft_id,details,design,revision);
    IF saved_revision <= revision OR saved_revision <> public.update_invitation_draft(draft_id,details,design,revision) THEN
        RAISE EXCEPTION 'Update replay failed';
    END IF;
    BEGIN
        PERFORM public.update_invitation_draft(draft_id,details || '{"title":"Stale"}',design,revision);
        RAISE EXCEPTION 'Concurrent stale write accepted';
    EXCEPTION WHEN serialization_failure THEN NULL;
    END;

    copy_id := public.duplicate_invitation_draft(draft_id);
    SELECT (v.design->>'coverMediaId')::uuid INTO copy_cover FROM public.invitation_versions v WHERE v.event_id = copy_id;
    IF copy_cover IS NULL OR copy_cover = cover_id
        OR NOT EXISTS (SELECT 1 FROM public.media_assets WHERE id = copy_cover AND storage_path = cover_path)
        OR (SELECT template_version_id FROM public.events WHERE id = copy_id) <>
           (SELECT template_version_id FROM public.events WHERE id = draft_id) THEN
        RAISE EXCEPTION 'Duplicate did not preserve media and template version';
    END IF;
    PERFORM public.delete_invitation_draft(copy_id);
    IF EXISTS (SELECT 1 FROM public.invitation_media_cleanup WHERE storage_path IN (cover_path,gallery_path)) THEN
        RAISE EXCEPTION 'Deleting copy queued shared file removal';
    END IF;

    PERFORM public.set_invitation_publication(draft_id,true);
    share_token := public.get_invitation_share_token(draft_id);
    IF public.get_public_invitation_media(share_token,gallery_id) IS DISTINCT FROM gallery_path THEN
        RAISE EXCEPTION 'Published gallery asset unavailable';
    END IF;
    SELECT updated_at INTO revision FROM public.events WHERE id = draft_id;
    PERFORM public.update_invitation_draft(draft_id,details || '{"title":"Updated invitation","date":""}',
        design - 'coverMediaId' - 'galleryMediaIds',revision);
    IF public.get_public_invitation(share_token)#>>'{details,title}' IS DISTINCT FROM 'Test invitation' THEN
        RAISE EXCEPTION 'Draft change leaked into published snapshot';
    END IF;
    BEGIN
        PERFORM public.remove_invitation_media(draft_id,cover_id);
        RAISE EXCEPTION 'Published media deletion allowed';
    EXCEPTION WHEN invalid_parameter_value THEN NULL;
    END;
    BEGIN
        PERFORM public.set_invitation_publication(draft_id,true);
        RAISE EXCEPTION 'Incomplete draft republished';
    EXCEPTION WHEN invalid_parameter_value THEN NULL;
    END;
    SELECT updated_at INTO revision FROM public.events WHERE id = draft_id;
    PERFORM public.update_invitation_draft(draft_id,details || '{"title":"Updated invitation"}',
        design - 'coverMediaId' - 'galleryMediaIds',revision);
    PERFORM public.set_invitation_publication(draft_id,true);
    IF public.get_public_invitation(share_token)#>>'{details,title}' IS DISTINCT FROM 'Updated invitation'
       OR public.get_public_invitation_media(share_token,gallery_id) IS NOT NULL THEN
        RAISE EXCEPTION 'Republishing did not change the active snapshot and media';
    END IF;

    PERFORM public.set_invitation_pin(draft_id,'731982');
    IF NOT public.invitation_requires_pin(share_token)
        OR public.get_public_invitation(share_token) IS NOT NULL
        OR public.unlock_invitation(share_token,'000000') IS NOT NULL THEN
        RAISE EXCEPTION 'PIN restrictions failed';
    END IF;
    guest_token := public.unlock_invitation(share_token,'731982');
    IF public.get_public_invitation(guest_token) IS NULL THEN RAISE EXCEPTION 'Guest unlock failed'; END IF;
    new_link := public.rotate_invitation_link(draft_id);
    IF new_link = share_token OR public.invitation_requires_pin(share_token)
        OR public.get_public_invitation(guest_token) IS NOT NULL THEN
        RAISE EXCEPTION 'Old link or PIN session survived rotation';
    END IF;
    guest_token := public.unlock_invitation(new_link,'731982');
    PERFORM public.archive_invitation(draft_id);
    IF public.get_public_invitation(guest_token) IS NOT NULL THEN RAISE EXCEPTION 'Archived invitation remains public'; END IF;
    PERFORM public.restore_invitation(draft_id);
    PERFORM public.set_invitation_publication(draft_id,true);
    IF public.get_public_invitation(guest_token) IS NOT NULL THEN RAISE EXCEPTION 'Old PIN session survived restore'; END IF;
    PERFORM public.set_invitation_publication(draft_id,false);
    PERFORM public.delete_invitation_draft(draft_id);
    IF (SELECT count(*) FROM public.invitation_media_cleanup WHERE storage_path IN (cover_path,gallery_path)) <> 2 THEN
        RAISE EXCEPTION 'Deleting last references did not queue storage cleanup';
    END IF;
    INSERT INTO public.events(owner_id,template_version_id,category,title,host_name,updated_at)
    SELECT CASE WHEN i <= 241 THEN owner_id ELSE other_id END, tv.id, t.category, 'Paging fixture', 'Host',
        now() - ((i / 20) || ' seconds')::interval
    FROM generate_series(1, 2500) i
    CROSS JOIN LATERAL (
        SELECT tv.id, tv.template_id FROM public.template_versions tv ORDER BY tv.id LIMIT 1
    ) tv JOIN public.templates t ON t.id = tv.template_id;
    SELECT e.updated_at, e.id INTO cursor_revision, cursor_id FROM public.events e
    WHERE e.owner_id = fixture.owner_id ORDER BY e.updated_at DESC, e.id DESC OFFSET 99 LIMIT 1;
    SELECT count(*) INTO loaded_count FROM public.events e
    WHERE e.owner_id = fixture.owner_id AND e.updated_at <= cursor_revision
        AND (e.updated_at < cursor_revision OR (e.updated_at = cursor_revision AND e.id < cursor_id));
    IF loaded_count <> 141 THEN RAISE EXCEPTION 'Cursor did not retain tied revisions or isolated owners'; END IF;
    ANALYZE public.events;
    FOR plan_line IN EXECUTE format(
        'EXPLAIN (ANALYZE, COSTS OFF) SELECT id, updated_at FROM public.events
         WHERE owner_id = %L AND updated_at <= %L AND (updated_at < %L OR (updated_at = %L AND id < %L))
         ORDER BY updated_at DESC, id DESC LIMIT 100',
        owner_id, cursor_revision, cursor_revision, cursor_revision, cursor_id
    ) LOOP
        RAISE NOTICE '%', plan_line;
    END LOOP;
END;
$$;

ROLLBACK;
