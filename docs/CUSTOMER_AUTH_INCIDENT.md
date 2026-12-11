# Signup 500 and profile permission audit

## Findings

- The configured local Supabase URL and publishable key reach the reported hosted project. The public Auth settings endpoint reports that sign-ups and the Phone provider are enabled.
- A request to the profile REST endpoint with only the publishable key returns 401 with SQLSTATE 42501. It runs as `anon`. Migration 009 denies anonymous profile-table access at the grant layer before RLS can expose any row. Keep this denial. The app's profile reads use the customer's authenticated session. The signup action calls GoTrue directly and does not make a profile REST preflight.
- A GoTrue signup 500 is a separate request. Its cause can be a database trigger, an Auth hook, or an SMS/infrastructure error. The repository's profile insert and sync triggers are security definer under the migrations. Their permissions depend on the function owner on the deployed database. A PostgreSQL 42501 from the signup transaction's trigger context would establish a relationship. The anonymous REST 42501 cannot establish it.
- Password-grant 400 is likewise insufficient to identify the error. The shared E.164 parser is used by signup and login, and the password is submitted unchanged from the named password field. Confirmed phone and historical sign-in do not establish the current password or the reason the specific request failed. Check the provider error code for that request.

## Read-only production investigation

1. Open **Supabase SQL Editor** on the reported project and run [customer-profile-audit.sql](../supabase/customer-profile-audit.sql) verbatim. It uses a read-only transaction. Keep the output as a baseline before any DDL.
2. In **Logs Explorer**, locate the failed `POST /auth/v1/signup` in Auth logs. Note the UTC timestamp, request ID, Auth error code, and message. Look at PostgreSQL errors for the same attempt, including SQLSTATE, role, and function/trigger CONTEXT. The database event may lack the Auth request ID. Correlate by a narrow time window plus the operation and trigger details before attributing a database error to signup.
3. If the Auth error indicates SMS, check **Authentication → Providers → Phone**, confirmation settings, configured SMS provider or Send SMS Hook, and the provider delivery logs. Also inspect **Authentication → Hooks** for an enabled Before User Created hook. Public settings do not reveal those settings. For setup see [Supabase phone authentication](https://supabase.com/docs/guides/auth/phone-login).
4. For the login attempt, use its Auth error code. An authorized operator can inspect only booleans about a specific account with the following read-only query. Replace the example with the customer's normalized number privately. Do not paste passwords or password hashes into the support thread.

```sql
BEGIN READ ONLY;
WITH target(phone) AS (VALUES ('+12025550100'))
SELECT count(*) > 0 AS auth_record_exists,
       coalesce(bool_or(u.phone_confirmed_at IS NOT NULL), false) AS phone_confirmed,
       coalesce(bool_or(nullif(u.encrypted_password, '') IS NOT NULL), false) AS has_password,
       coalesce(bool_or(u.last_sign_in_at IS NOT NULL), false) AS signed_in_before,
       coalesce(bool_or(p.id IS NOT NULL), false) AS profile_exists
FROM target
JOIN auth.users AS u ON u.phone IN (target.phone, ltrim(target.phone, '+'))
LEFT JOIN public.profiles AS p ON p.id = u.id;
ROLLBACK;
```

For temporary server correlation in a Vercel environment, set `CUSTOMER_AUTH_DIAGNOSTICS=true` and redeploy. Logs include the operation, HTTP status, provider error code or SQLSTATE when supplied, and a recognized provider request ID. The app records a safe error summary and does not log request bodies or arbitrary provider messages. Turn off the setting after collecting the relevant logs. Development logging is already enabled. If Auth exposes only a generic database failure, use the PostgreSQL event for the SQLSTATE and CONTEXT.

## Guarded migration and rollback

[Migration 020](../supabase/migrations/020_profile_trigger_security.sql) recognizes the migration 009 trigger bodies and the older profile-sync body from migration 003 and requires both triggers to remain attached and enabled. It corrects owner, security mode, and search path for these functions without rewriting their bodies or granting the Auth worker access to profiles. The transaction stops if the bodies or bindings differ, RLS is off, or the trusted owner cannot perform the writes under RLS. It leaves profile grants, policies, rows, and administrator assignments alone. Migration 019 handles existing missing profiles.

Review the audit and confirmed Auth/SQL error before applying anything to production. For staging, inspect `npx supabase db push --dry-run`, then apply migrations in order. For a controlled SQL Editor release, paste the complete migration 020 file after approval and after confirming earlier migrations are present. If 020 raises an exception, the transaction rolls back. Do not force the migration past the guard. A custom trigger body or hook requires diagnosis against its actual definition.

For a post-commit rollback, use the pre-migration audit output. On staging, restore each function using its captured `pg_get_functiondef` SQL, restore the captured owner with `ALTER FUNCTION public.handle_new_user() OWNER TO <original_owner>;` and `ALTER FUNCTION public.sync_auth_profile() OWNER TO <original_owner>;`, and restore only approved prior EXECUTE grants from the saved ACL. Do this in one transaction and repeat the read-only audit before repeating it in production. Avoid restoring a public execution grant or a security mode that reproduced the signup failure. A rollback needs no table changes or customer-data edits.

If the live audit shows **only** an authenticated profile-grant regression after migration 009 and the existing own-row policies and RLS are intact, the exact migration-009 grants to restore are:

```sql
BEGIN;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, contact_email, preferred_language, avatar_url) ON public.profiles TO authenticated;
COMMIT;
```

These grants are independent of trigger-owner permissions. Do not execute them to fix an anonymous HEAD denial. The [customer authentication runbook](CUSTOMER_AUTH.md) covers local tests, isolated Supabase credentials, SMS setup, and Vercel variables.

## Files changed for this incident

- Database review and remediation: `supabase/customer-profile-audit.sql`, `supabase/migrations/020_profile_trigger_security.sql`, `supabase/test/profile-trigger-security.sql`.
- Auth and diagnostics: `src/app/signup/actions.ts`, `src/lib/supabase/server.ts`, `src/lib/auth/customer-auth-errors.ts`, `src/services/auth.service.ts`.
- Tests: `src/app/signup/actions.test.ts`, `src/lib/auth/customer-auth-errors.test.ts`.
- Runbooks: `docs/CUSTOMER_AUTH.md`, `docs/CUSTOMER_AUTH_INCIDENT.md`.
