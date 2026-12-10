BEGIN;

CREATE FUNCTION public.submit_invitation_rsvp(p_token text, p_response jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    target_id uuid;
    response_id uuid;
    phone_number text := nullif(p_response->>'phone', '');
    guest_name text := btrim(p_response->>'guestName');
BEGIN
    SELECT id INTO target_id FROM public.events
    WHERE public_token = p_token AND status = 'published' AND pin_hash IS NULL FOR SHARE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invitation unavailable' USING ERRCODE = 'P0002';
    END IF;
    IF guest_name IS NULL OR length(guest_name) NOT BETWEEN 2 AND 100
       OR length(coalesce(p_response->>'message','')) > 500
       OR (phone_number IS NOT NULL AND phone_number !~ '^[6-9][0-9]{9}$')
       OR ((p_response->>'reminderConsent')::boolean IS TRUE AND phone_number IS NULL) THEN
        RAISE EXCEPTION 'Invalid RSVP' USING ERRCODE = '22023';
    END IF;
    INSERT INTO public.rsvps(event_id, guest_name, phone, response, guest_count, message)
    VALUES(target_id, guest_name, phone_number, p_response->>'status',
           (p_response->>'guestCount')::integer, nullif(p_response->>'message',''))
    RETURNING id INTO response_id;
    IF (p_response->>'reminderConsent')::boolean IS TRUE THEN
        INSERT INTO public.notification_subscriptions(event_id, rsvp_id, channel, destination, consent_given, consent_at)
        VALUES(target_id, response_id, 'sms', phone_number, true, now())
        ON CONFLICT(event_id, channel, destination) DO UPDATE
        SET rsvp_id = excluded.rsvp_id, consent_given = true, consent_at = now(), revoked_at = NULL;
    END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.submit_invitation_rsvp(text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_invitation_rsvp(text,jsonb) TO anon, authenticated;

CREATE FUNCTION public.get_workspace_records(p_admin boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    viewer uuid := auth.uid();
    admin_role text;
BEGIN
    IF p_admin THEN
        SELECT role INTO admin_role FROM public.admin_roles WHERE user_id = viewer AND is_active;
        IF admin_role IS NULL THEN
            RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
        END IF;
    ELSIF viewer IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
    END IF;
    RETURN (
        WITH visible_events AS MATERIALIZED (
            SELECT * FROM public.events WHERE p_admin OR owner_id = viewer
        )
        SELECT jsonb_build_object(
            'invitations', coalesce((
                SELECT jsonb_agg(jsonb_build_object(
                    'id', e.id, 'ownerId', e.owner_id, 'category', e.category, 'status', e.status,
                    'templateId', t.slug, 'createdAt', e.created_at, 'updatedAt', e.updated_at,
                    'details', jsonb_build_object('title', e.title, 'hostName', e.host_name,
                        'date', coalesce(e.event_date::text,''), 'time', coalesce(left(e.event_time::text,5),''),
                        'venue', coalesce(e.venue,'')),
                    'design', jsonb_build_object('backgroundColor', v.design->>'backgroundColor','primaryColor',v.design->>'primaryColor')
                ) ORDER BY e.updated_at DESC)
                FROM visible_events e
                JOIN public.template_versions tv ON tv.id = e.template_version_id
                JOIN public.templates t ON t.id = tv.template_id
                LEFT JOIN LATERAL (
                    SELECT design FROM public.invitation_versions WHERE event_id = e.id ORDER BY version DESC LIMIT 1
                ) v ON true
            ), '[]'::jsonb),
            'responses', coalesce((
                SELECT jsonb_agg(jsonb_build_object(
                    'id', r.id, 'invitationId', r.event_id,
                    'guestName', CASE WHEN admin_role = 'analyst' THEN '' ELSE r.guest_name END,
                    'phone', CASE WHEN admin_role = 'analyst' THEN '' ELSE coalesce(r.phone,'') END,
                    'message', CASE WHEN admin_role = 'analyst' THEN '' ELSE coalesce(r.message,'') END,
                    'status', r.response, 'guestCount', r.guest_count, 'createdAt', r.created_at, 'updatedAt', r.updated_at,
                    'reminderConsent', EXISTS (SELECT 1 FROM public.notification_subscriptions s
                        WHERE s.event_id = r.event_id AND s.rsvp_id = r.id AND s.consent_given AND s.revoked_at IS NULL)
                ))
                FROM public.rsvps r JOIN visible_events e ON e.id = r.event_id
            ), '[]'::jsonb),
            'auditLogs', CASE WHEN admin_role = 'super_admin' THEN coalesce((
                SELECT jsonb_agg(jsonb_build_object(
                    'id', a.id, 'adminId', a.actor_id, 'action', a.action,
                    'target', coalesce(a.resource_id::text, a.resource_type),
                    'description', coalesce(a.description,''), 'createdAt', a.created_at
                ) ORDER BY a.created_at DESC)
                FROM (SELECT * FROM public.audit_logs ORDER BY created_at DESC LIMIT 100) a
            ), '[]'::jsonb) ELSE '[]'::jsonb END,
            'reminders', coalesce((
                SELECT jsonb_agg(jsonb_build_object(
                    'id', r.id, 'ownerId', e.owner_id, 'invitationId', r.event_id,
                    'title', CASE WHEN p_admin AND admin_role <> 'super_admin' THEN '' ELSE r.title END,
                    'message', CASE WHEN p_admin AND admin_role <> 'super_admin' THEN '' ELSE r.message END,
                    'channel', r.channel, 'scheduledAt', r.scheduled_at, 'status', r.status,
                    'createdAt', r.created_at, 'updatedAt', r.updated_at
                ))
                FROM public.reminder_rules r JOIN visible_events e ON e.id = r.event_id
                WHERE r.channel IN ('sms','whatsapp') AND r.status IN ('scheduled','cancelled')
            ), '[]'::jsonb)
        )
    );
END;
$$;

CREATE FUNCTION public.moderate_invitation(p_event_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.admin_roles WHERE user_id = auth.uid() AND is_active
                   AND role IN ('super_admin','moderator')) THEN
        RAISE EXCEPTION 'Moderator access required' USING ERRCODE = '42501';
    END IF;
    UPDATE public.events SET status = 'draft', published_version_id = NULL, published_at = NULL
    WHERE id = p_event_id AND status = 'published';
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Published invitation unavailable' USING ERRCODE = 'P0002';
    END IF;
    INSERT INTO public.audit_logs(actor_id, action, resource_type, resource_id, description)
    VALUES (auth.uid(), 'UNPUBLISH_INVITATION', 'invitation', p_event_id, 'Invitation unpublished.');
END;
$$;

REVOKE ALL ON FUNCTION public.get_workspace_records(boolean), public.moderate_invitation(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_workspace_records(boolean), public.moderate_invitation(uuid) TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reminder_rules TO authenticated;
CREATE POLICY workspace_read_reminders ON public.reminder_rules FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.owner_id = (SELECT auth.uid())));
CREATE POLICY workspace_create_reminders ON public.reminder_rules FOR INSERT TO authenticated
WITH CHECK (status = 'scheduled' AND EXISTS (
    SELECT 1 FROM public.events e WHERE e.id = event_id AND e.owner_id = (SELECT auth.uid()) AND e.status = 'published'
));
CREATE POLICY workspace_update_reminders ON public.reminder_rules FOR UPDATE TO authenticated
USING (status = 'scheduled' AND EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.owner_id = (SELECT auth.uid())))
WITH CHECK (status IN ('scheduled','cancelled') AND EXISTS (
    SELECT 1 FROM public.events e WHERE e.id = event_id AND e.owner_id = (SELECT auth.uid())
    AND (reminder_rules.status = 'cancelled' OR e.status = 'published')
));
CREATE POLICY workspace_delete_reminders ON public.reminder_rules FOR DELETE TO authenticated
USING (status IN ('scheduled','cancelled') AND EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.owner_id = (SELECT auth.uid())));
COMMIT;
