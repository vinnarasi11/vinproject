BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE TABLE public.invitation_pin_attempts (
    event_id uuid PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
    window_started_at timestamptz NOT NULL,
    failures integer NOT NULL
);
CREATE TABLE public.invitation_guest_sessions (
    token_hash bytea PRIMARY KEY,
    event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    link_token text NOT NULL,
    published_at timestamptz NOT NULL,
    expires_at timestamptz NOT NULL
);
CREATE INDEX invitation_guest_sessions_event_expiry ON public.invitation_guest_sessions(event_id, expires_at);
ALTER TABLE public.invitation_pin_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitation_guest_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.invitation_pin_attempts, public.invitation_guest_sessions FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.invalidate_invitation_guest_sessions() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    DELETE FROM public.invitation_guest_sessions WHERE event_id = NEW.id;
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.invalidate_invitation_guest_sessions() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER invalidate_invitation_guest_sessions AFTER UPDATE ON public.events
FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status OR OLD.public_token IS DISTINCT FROM NEW.public_token
    OR OLD.pin_hash IS DISTINCT FROM NEW.pin_hash OR OLD.published_version_id IS DISTINCT FROM NEW.published_version_id)
EXECUTE FUNCTION public.invalidate_invitation_guest_sessions();

CREATE FUNCTION public.set_invitation_pin(p_event_id uuid, p_pin text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF p_pin IS NOT NULL AND p_pin !~ '^[0-9]{6,12}$' THEN
        RAISE EXCEPTION 'Use a PIN with 6 to 12 digits' USING ERRCODE = '22023';
    END IF;
    UPDATE public.events SET pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf', 10))
    WHERE id = p_event_id AND owner_id = auth.uid() AND status IN ('draft','published');
    IF NOT FOUND THEN RAISE EXCEPTION 'Invitation unavailable' USING ERRCODE = 'P0002'; END IF;
    DELETE FROM public.invitation_pin_attempts WHERE event_id = p_event_id;
    RETURN p_event_id;
END;
$$;

CREATE FUNCTION public.invitation_requires_pin(p_token text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT EXISTS (SELECT 1 FROM public.events WHERE public_token = p_token AND status = 'published' AND pin_hash IS NOT NULL)
$$;

CREATE FUNCTION public.unlock_invitation(p_token text, p_pin text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    invitation public.events%ROWTYPE;
    attempts integer;
    guest_token text;
BEGIN
    IF p_pin IS NULL OR p_pin !~ '^[0-9]{6,12}$' THEN RETURN NULL; END IF;
    SELECT * INTO invitation FROM public.events
    WHERE public_token = p_token AND status = 'published' AND pin_hash IS NOT NULL FOR UPDATE;
    IF NOT FOUND THEN RETURN NULL; END IF;
    INSERT INTO public.invitation_pin_attempts VALUES (invitation.id, now(), 1)
    ON CONFLICT (event_id) DO UPDATE SET
        window_started_at = CASE WHEN invitation_pin_attempts.window_started_at < now() - interval '1 minute'
            THEN now() ELSE invitation_pin_attempts.window_started_at END,
        failures = CASE WHEN invitation_pin_attempts.window_started_at < now() - interval '1 minute'
            THEN 1 ELSE least(invitation_pin_attempts.failures + 1, 11) END
    RETURNING failures INTO attempts;
    IF attempts > 10 THEN RETURN NULL; END IF;
    IF extensions.crypt(p_pin, invitation.pin_hash) IS DISTINCT FROM invitation.pin_hash THEN RETURN NULL; END IF;
    DELETE FROM public.invitation_pin_attempts WHERE event_id = invitation.id;
    DELETE FROM public.invitation_guest_sessions WHERE event_id = invitation.id AND
        (expires_at <= now() OR link_token <> invitation.public_token OR published_at <> invitation.published_at);
    guest_token := encode(extensions.gen_random_bytes(32), 'hex');
    INSERT INTO public.invitation_guest_sessions VALUES
        (extensions.digest(guest_token, 'sha256'), invitation.id, p_token, invitation.published_at, now() + interval '2 hours');
    RETURN guest_token;
END;
$$;

CREATE FUNCTION public.public_invitation_event_id(p_token text)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT e.id FROM public.events e WHERE e.status = 'published' AND e.public_token = p_token AND e.pin_hash IS NULL
    UNION ALL
    SELECT e.id FROM public.invitation_guest_sessions s JOIN public.events e ON e.id = s.event_id
    WHERE s.token_hash = extensions.digest(p_token, 'sha256') AND s.expires_at > now()
      AND e.status = 'published' AND e.pin_hash IS NOT NULL AND e.public_token = s.link_token AND e.published_at = s.published_at
    LIMIT 1
$$;

REVOKE ALL ON FUNCTION public.public_invitation_event_id(text), public.set_invitation_pin(uuid,text),
    public.unlock_invitation(text,text), public.invitation_requires_pin(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_invitation_pin(uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unlock_invitation(text,text), public.invitation_requires_pin(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_public_invitation(p_token text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT jsonb_build_object('id', e.id, 'templateId', t.slug, 'details', v.content, 'design', v.design, 'linkToken', e.public_token)
    FROM public.events e
    JOIN public.invitation_versions v ON v.event_id = e.id AND v.id = e.published_version_id
    JOIN public.template_versions tv ON tv.id = v.template_version_id
    JOIN public.templates t ON t.id = tv.template_id
    WHERE e.id = public.public_invitation_event_id(p_token)
$$;


CREATE OR REPLACE FUNCTION public.get_public_invitation_media(p_token text, p_media_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT m.storage_path FROM public.events e
    JOIN public.invitation_versions v ON v.event_id = e.id AND v.id = e.published_version_id
    JOIN public.media_assets m ON m.event_id = e.id
    WHERE e.id = public.public_invitation_event_id(p_token)
        AND m.id = p_media_id AND m.bucket_name = 'invitation-media' AND m.media_type = 'image'
        AND public.invitation_design_uses_media(v.design, m.id)
$$;


CREATE OR REPLACE FUNCTION public.submit_invitation_rsvp(p_token text, p_response jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    target_id uuid;
    response_id uuid;
    phone_number text := nullif(p_response->>'phone', '');
    guest_name text := btrim(p_response->>'guestName');
BEGIN
    SELECT id INTO target_id FROM public.events
    WHERE id = public.public_invitation_event_id(p_token) AND status = 'published' FOR SHARE;
    IF NOT FOUND OR public.public_invitation_event_id(p_token) IS DISTINCT FROM target_id THEN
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

COMMIT;
