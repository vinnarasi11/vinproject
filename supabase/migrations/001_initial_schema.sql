-- INVITE STUDIO | Initial database migration
-- Fresh database only. Run once as the database owner.
BEGIN;

CREATE TABLE public.profiles (
 id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 full_name text NOT NULL DEFAULT '', email text, phone text, avatar_url text,
 preferred_language text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en','ta')),
 timezone text NOT NULL DEFAULT 'Asia/Kolkata',
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.templates (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, name text NOT NULL,
 category text NOT NULL CHECK (category IN ('wedding','birthday','engagement','celebration')),
 description text, thumbnail_url text, preview_url text,
 is_premium boolean NOT NULL DEFAULT false, is_active boolean NOT NULL DEFAULT true,
 sort_order integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.template_versions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), template_id uuid NOT NULL REFERENCES public.templates(id) ON DELETE RESTRICT,
 version integer NOT NULL CHECK (version > 0), design_config jsonb NOT NULL DEFAULT '{}', content_schema jsonb NOT NULL DEFAULT '{}',
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(template_id,version)
);
CREATE TABLE public.events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 template_version_id uuid NOT NULL REFERENCES public.template_versions(id) ON DELETE RESTRICT,
 title text NOT NULL, host_name text NOT NULL, category text NOT NULL CHECK (category IN ('wedding','birthday','engagement','celebration')),
 description text, event_date date, event_time time, timezone text NOT NULL DEFAULT 'Asia/Kolkata', venue text, address text, map_url text,
 language text NOT NULL DEFAULT 'en' CHECK(language IN ('en','ta')),
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
 public_token text NOT NULL UNIQUE DEFAULT (replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','')),
 pin_hash text, published_version_id uuid, published_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(status <> 'published' OR (published_version_id IS NOT NULL AND published_at IS NOT NULL AND event_date IS NOT NULL AND event_time IS NOT NULL))
);
CREATE TABLE public.event_sessions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
 title text NOT NULL, description text, session_date date NOT NULL, start_time time NOT NULL, end_time time,
 venue text, address text, map_url text, sort_order integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.invitation_versions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
 template_version_id uuid NOT NULL REFERENCES public.template_versions(id) ON DELETE RESTRICT,
 version integer NOT NULL CHECK(version > 0), content jsonb NOT NULL DEFAULT '{}', design jsonb NOT NULL DEFAULT '{}',
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(event_id,version), UNIQUE(event_id,id)
);
ALTER TABLE public.events ADD CONSTRAINT events_published_version_fk FOREIGN KEY(id,published_version_id) REFERENCES public.invitation_versions(event_id,id) DEFERRABLE INITIALLY DEFERRED;
CREATE TABLE public.media_assets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
 file_name text NOT NULL, storage_path text UNIQUE NOT NULL, bucket_name text NOT NULL DEFAULT 'invitation-media',
 media_type text NOT NULL CHECK(media_type IN ('image','video','audio','document')),
 purpose text NOT NULL DEFAULT 'gallery' CHECK(purpose IN ('cover','background','gallery','other')),
 mime_type text, file_size bigint CHECK(file_size >= 0), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.rsvps (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
 guest_name text NOT NULL, phone text, email text, response text NOT NULL CHECK(response IN ('attending','maybe','declined')),
 guest_count integer NOT NULL DEFAULT 1 CHECK(guest_count BETWEEN 0 AND 10), message text,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(event_id,id),
 CHECK(response <> 'attending' OR guest_count >= 1), CHECK(response <> 'declined' OR guest_count = 0)
);
CREATE TABLE public.notification_subscriptions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
 rsvp_id uuid, channel text NOT NULL CHECK(channel IN ('sms','whatsapp','email')), destination text NOT NULL,
 consent_given boolean NOT NULL DEFAULT false, consent_at timestamptz, consent_version text, revoked_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(event_id,rsvp_id) REFERENCES public.rsvps(event_id,id) ON DELETE CASCADE,
 UNIQUE(event_id,channel,destination), UNIQUE(event_id,id), CHECK(NOT consent_given OR consent_at IS NOT NULL)
);
CREATE TABLE public.reminder_rules (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
 title text NOT NULL, message text NOT NULL, channel text NOT NULL CHECK(channel IN ('sms','whatsapp','email')),
 scheduled_at timestamptz NOT NULL, status text NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','processing','completed','cancelled','failed')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(event_id,id)
);
CREATE TABLE public.notification_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
 reminder_rule_id uuid NOT NULL, subscription_id uuid NOT NULL, channel text NOT NULL CHECK(channel IN ('sms','whatsapp','email')),
 scheduled_at timestamptz NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','sent','failed','cancelled')),
 attempt_count integer NOT NULL DEFAULT 0 CHECK(attempt_count >= 0), max_attempts integer NOT NULL DEFAULT 3 CHECK(max_attempts > 0),
 next_retry_at timestamptz, locked_at timestamptz, sent_at timestamptz, last_error text, idempotency_key text UNIQUE NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(event_id,reminder_rule_id) REFERENCES public.reminder_rules(event_id,id) ON DELETE CASCADE,
 FOREIGN KEY(event_id,subscription_id) REFERENCES public.notification_subscriptions(event_id,id) ON DELETE CASCADE,
 UNIQUE(reminder_rule_id,subscription_id)
);
CREATE TABLE public.delivery_attempts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), notification_job_id uuid NOT NULL REFERENCES public.notification_jobs(id) ON DELETE CASCADE,
 attempt_number integer NOT NULL CHECK(attempt_number > 0), provider text NOT NULL, provider_message_id text,
 status text NOT NULL CHECK(status IN ('accepted','delivered','failed','rejected')), error_code text, error_message text, provider_response jsonb,
 attempted_at timestamptz NOT NULL DEFAULT now(), UNIQUE(notification_job_id,attempt_number)
);
CREATE TABLE public.admin_roles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
 role text NOT NULL CHECK(role IN ('super_admin','moderator','analyst')), is_active boolean NOT NULL DEFAULT true,
 assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.audit_logs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
 action text NOT NULL, resource_type text NOT NULL, resource_id uuid, description text, metadata jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_events_owner ON public.events(owner_id);
CREATE INDEX idx_events_owner_status ON public.events(owner_id,status);
CREATE INDEX idx_events_category ON public.events(category);
CREATE INDEX idx_events_updated_at ON public.events(updated_at DESC);
CREATE INDEX idx_events_template_version ON public.events(template_version_id);
CREATE INDEX idx_templates_category_active ON public.templates(category,is_active);
CREATE INDEX idx_event_sessions_event ON public.event_sessions(event_id,sort_order);
CREATE INDEX idx_invitation_versions_template ON public.invitation_versions(template_version_id);
CREATE INDEX idx_media_assets_event ON public.media_assets(event_id);
CREATE INDEX idx_rsvps_event_response ON public.rsvps(event_id,response);
CREATE INDEX idx_rsvps_created_at ON public.rsvps(created_at DESC);
CREATE INDEX idx_subscriptions_event_consent ON public.notification_subscriptions(event_id,consent_given);
CREATE INDEX idx_reminder_rules_event ON public.reminder_rules(event_id);
CREATE INDEX idx_reminder_rules_schedule ON public.reminder_rules(status,scheduled_at);
CREATE INDEX idx_notification_jobs_schedule ON public.notification_jobs(status,scheduled_at);
CREATE INDEX idx_notification_jobs_retry ON public.notification_jobs(next_retry_at) WHERE status='failed';
CREATE INDEX idx_notification_jobs_subscription ON public.notification_jobs(subscription_id);
CREATE INDEX idx_audit_logs_actor ON public.audit_logs(actor_id);
CREATE INDEX idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- Timestamp triggers
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN NEW.updated_at=now(); RETURN NEW; END;
$$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['profiles','templates','events','event_sessions','rsvps','notification_subscriptions','reminder_rules','notification_jobs','admin_roles'] LOOP
 EXECUTE format('CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',t);
 END LOOP;
END; $$;

-- Create a profile for every new Supabase Auth user
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 INSERT INTO public.profiles(id,full_name,email,phone) VALUES(NEW.id,coalesce(NEW.raw_user_meta_data->>'full_name',''),NEW.email,NEW.phone) ON CONFLICT(id) DO NOTHING;
 RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC,anon,authenticated;
INSERT INTO public.profiles(id,full_name,email,phone) SELECT id,coalesce(raw_user_meta_data->>'full_name',''),email,phone FROM auth.users ON CONFLICT(id) DO NOTHING;

-- Deny application access until Phase 2.3 grants and policies are installed.
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['profiles','templates','template_versions','events','event_sessions','invitation_versions','media_assets','rsvps','notification_subscriptions','reminder_rules','notification_jobs','delivery_attempts','admin_roles','audit_logs'] LOOP
 EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated',t);
 END LOOP;
END; $$;

-- Seed the existing frontend templates
INSERT INTO public.templates(slug,name,category,description,sort_order) VALUES
 ('royal-wedding','Royal Wedding','wedding','Elegant wedding invitation with royal gold styling',1),
 ('lavender-dreams','Lavender Dreams','birthday','Animated lavender birthday invitation',2),
 ('forever-together','Forever Together','engagement','Romantic engagement invitation',3),
 ('golden-moments','Golden Moments','celebration','Premium black and gold celebration invitation',4);
INSERT INTO public.template_versions(template_id,version,design_config)
SELECT id,1,CASE slug
 WHEN 'royal-wedding' THEN '{"backgroundColor":"#FFF9ED","primaryColor":"#926B30","textColor":"#533C20","fontFamily":"serif","animation":"fade","showCountdown":true}'::jsonb
 WHEN 'lavender-dreams' THEN '{"backgroundColor":"#F3E8FF","primaryColor":"#7C3AED","textColor":"#4C1D95","fontFamily":"serif","animation":"fade","showCountdown":true}'::jsonb
 WHEN 'forever-together' THEN '{"backgroundColor":"#FFF1F2","primaryColor":"#9F3658","textColor":"#831843","fontFamily":"serif","animation":"slide","showCountdown":true}'::jsonb
 WHEN 'golden-moments' THEN '{"backgroundColor":"#171717","primaryColor":"#D4AF37","textColor":"#FFFFFF","fontFamily":"serif","animation":"zoom","showCountdown":true}'::jsonb
 END FROM public.templates WHERE slug IN ('royal-wedding','lavender-dreams','forever-together','golden-moments');
COMMIT;

