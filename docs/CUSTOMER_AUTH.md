# Customer authentication

KV Studio uses Supabase Auth for phone credentials and sessions. The existing database trigger creates one profile per Auth user and stores the name, phone, and optional contact email. The password and confirmation input never enter the profile table. Customer signup does not assign an administrator role. Administrator access continues to use the existing database-backed role checks.

Each customer signs up and signs in with their own mobile number. For a local number, enter its country code in the separate field. A complete international number starting with `+` or `00` uses the prefix in the number itself. This works even when the country-code field shows the default `+91`.

## Hosted Supabase setup

1. In the correct project, open **Authentication → Providers → Phone**. Enable the Phone provider and **Confirm phone**. Under the authentication settings, enable **Allow new users to sign up** after configuring SMS. Keep phone confirmation enabled in production.
2. In **Phone**, select an SMS provider. For **Twilio**, enter the Account SID, Auth Token, and Message Service SID from a Messaging Service with an SMS-capable sender. For **Twilio Verify**, use a Verification Service SID in the provider's service field. Save and check provider delivery logs in staging before releasing. Use six-digit OTPs, and keep the per-recipient resend interval and the project SMS and verification rate limits enabled. The UI waits at least 60 seconds between resend attempts. Supabase enforces its limits independently. [Phone and SMS configuration](https://supabase.com/docs/guides/auth/phone-login) · [Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits)
3. In **Authentication → URL Configuration**, set **Site URL** to the deployed KV Studio origin. Allow the exact deployed `/auth/callback` URL and `http://localhost:3000/auth/callback` in the appropriate project if needed. The SMS code flow verifies in the app and does not use a redirect URL. The callback remains available for flows that require one. [Redirect URL configuration](https://supabase.com/docs/guides/auth/redirect-urls)
4. Compare migration history with this repo before pushing. After confirming the linked project, review `npx supabase db push --dry-run`. Apply missing migrations in order, including `019_customer_auth_recovery.sql`, using `npx supabase db push`. Migration 009 contains the signup profile trigger and profile access policies. Migration 019 backfills missing profiles without overwriting edits and adds service-role-only recovery grants. Apply migrations to staging first.
5. Keep **Require current password** enabled for signed-in password changes. Customer recovery uses a separate verified SMS flow with one-time grants. Accounts with an administrator role or verified MFA factor cannot use customer SMS password recovery.

## Environment and Vercel

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL for the environment being deployed |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key for that project. A legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is supported when the publishable key is absent |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for the same project. Required for customer recovery and the app's existing privileged operations |
| `ALLOW_UNVERIFIED_PHONE_SIGNUP` | Optional `true` for loopback development with phone confirmation off in the disposable local stack |

Set these in **Vercel → Project → Settings → Environment Variables** for the appropriate Production and Preview environments. Use a separate Supabase project for Preview when testing authentication. Redeploy after changing environment variables so the public values are embedded in the new build. Store SMS credentials in Supabase, and keep the service role key out of frontend variables, build output, and source control. [Vercel environment variables](https://vercel.com/docs/environment-variables)

## Local and isolated tests

- Start a disposable Supabase stack with Docker running and `npx supabase start`. Apply migrations with `npx supabase migration up --local` if needed. Copy the local URL and keys to `.env.local`, then run `npm run dev`.
- For the local signup and persistence test, use the checked-in local Auth settings, set `ALLOW_UNVERIFIED_PHONE_SIGNUP=true` for the local server, and run `npm run test:e2e -- tests/e2e/customer-account.spec.ts` with `INVITE_TEST_LOCAL_AUTH=true` and an unused reserved `INVITE_TEST_MOBILE` such as `2025550100`. Point the app and tests at the disposable local stack.
- For signup confirmation and password recovery with an actual Supabase Auth service, use a dedicated non-production project with the migrations and the guard in `supabase/test/hosted-e2e-guard.sql`. Configure two reserved test phone numbers and fixed OTPs in that project's Auth settings. Copy `.env.test.example` to `.env.test.local` and fill in the isolated values. Run `npm run test:e2e:hosted`. The launcher validates the project and isolation marker before it creates any fixtures. Do not configure fixed OTPs on production.
- Run the SQL checks in `supabase/test/customer-auth.sql` as the database owner in a disposable migrated database. They assert that Auth inserts create exactly the expected profile details, customer metadata cannot assign an administrator role, and recovery grants are private, replaceable, expiring, and single-use.
- Run `npm run lint`, `npx tsc --noEmit`, `npm run test`, and `npm run build`.

## Diagnosing rejected requests

For the signup 500 and profile 42501 incident, see the [read-only audit, guarded migration, and rollback runbook](CUSTOMER_AUTH_INCIDENT.md).

Use **Logs Explorer → Auth** for the failed operation and timestamp. A password-token HTTP 400 is insufficient to distinguish rejected credentials from other Auth validation failures. Compare the stored Auth phone with the submitted normalized E.164 number. A phone being confirmed and a previous successful sign-in do not establish that the current password matches. Use verified SMS recovery when the password is unavailable.

If Auth reports **Database error saving new user**, open the PostgreSQL logs for that request to get the SQLSTATE and failing trigger. Check that migration 009 is applied and that `auth.users` has `on_auth_user_created` attached to `public.handle_new_user`. The trigger and Auth insert run in the same PostgreSQL transaction. Do not retry by manually creating the customer or by writing a password hash.

Next development logs contain operation names, approved error summaries, error codes, and status. The hosted public settings endpoint can confirm whether signup and the phone provider are enabled. Checking phone confirmation, SMS delivery, redirect settings, live profile triggers, and Vercel environment values requires access to those dashboards.

## Files changed in the customer authentication pass

- Dependencies and setup: `package.json`, `package-lock.json`, `README.md`, `docs/CUSTOMER_AUTH.md`.
- UI: `src/components/auth/LoginForm.tsx`, `src/components/auth/PasswordRecoveryForm.tsx`, `src/hooks/useSmsCooldown.ts`, `src/app/forgot-password/page.tsx`.
- Server: `src/app/signup/actions.ts`, `src/app/forgot-password/actions.ts`, `src/app/auth/callback/route.ts`, `src/lib/auth/customer-auth-errors.ts`, `src/lib/auth/customer-registration.ts`, `src/lib/supabase/config.ts`, `src/lib/supabase/server.ts`, `src/schemas/auth.ts`, `src/services/auth.service.ts`.
- Database: `supabase/migrations/019_customer_auth_recovery.sql`.
- Tests: `src/app/signup/actions.test.ts`, `src/app/forgot-password/actions.test.ts`, `src/lib/auth/customer-registration.test.ts`, `src/schemas/auth.test.ts`, `supabase/test/customer-auth.sql`, `tests/e2e/customer-account.spec.ts`, `tests/e2e/hosted-auth.spec.ts`.
