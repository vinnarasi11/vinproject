# Customer authentication

The KV Studio web application uses Supabase Auth email/password credentials without signup email confirmation. On successful signup, Supabase returns a session and the customer is signed in directly to the dashboard. Password recovery still uses a one-time Supabase recovery session and `/auth/callback` before opening `/reset-password`. The callback exchanges recovery PKCE codes through the server client so Supabase session cookies are retained. The existing database trigger creates one profile per Auth user and stores the name and contact details. Passwords never enter the profile table, and customer signup does not assign an administrator role. Administrator access continues to use the existing database-backed role checks. This web flow does not change phone authentication used by separate mobile integrations.

## Hosted Supabase setup

1. In **Authentication → Providers → Email**, enable email/password sign-in and new user registration. Turn off **Confirm email** so signup returns an authenticated session immediately. Configure SMTP only if password recovery emails are required. [Email and password authentication](https://supabase.com/docs/guides/auth/passwords) · [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
2. In **Authentication → URL Configuration**, set **Site URL** to the deployed KV Studio origin. Add the exact deployed `/auth/callback` URL and `http://localhost:3000/auth/callback` to the redirect allow list for password recovery. Recovery emails return through this callback, which accepts only same-origin dashboard destinations and always routes recovery sessions to `/reset-password`. [Redirect URL configuration](https://supabase.com/docs/guides/auth/redirect-urls)
3. Configure the minimum password length and complexity to match the application (at least eight characters with uppercase, lowercase, and a number). Keep Auth email rate limits enabled.
4. Compare migration history with this repo before pushing. After confirming the linked project, review `npx supabase db push --dry-run` and apply only reviewed migrations in order. Migration 009 contains the signup profile trigger and profile access policies. Apply schema migrations to staging first; email/password authentication does not require the legacy phone-recovery grants.
5. Keep **Require current password** enabled for signed-in password changes. The recovery action also verifies the `recovery` authentication claim before changing a password.

## Environment and Vercel

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL for the environment being deployed |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key for that project. A legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is supported when the publishable key is absent |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for the same project. Required by existing privileged server operations; customer password recovery uses the user's verified session |

Set these in **Vercel → Project → Settings → Environment Variables** for the appropriate Production and Preview environments. Use a separate Supabase project for Preview when testing authentication. Redeploy after changing environment variables so the public values are embedded in the new build. Store SMTP credentials in Supabase Auth, and keep the service role key out of frontend variables, build output, and source control. [Vercel environment variables](https://vercel.com/docs/environment-variables)

## Local and isolated tests

- Start a disposable Supabase stack with Docker running and `npx supabase start`. Apply migrations with `npx supabase migration up --local` if needed. Copy the local URL and keys to `.env.local`, then run `npm run dev`.
- Run `npx vitest run` for the web authentication unit tests, `npx tsc --noEmit`, and `npm run build`. For signup and recovery verification, use a disposable Supabase project with email confirmation disabled and configure SMTP/callback redirects if testing password recovery.
- The hosted E2E authentication fixture still expects the legacy phone/SMS customer UI and is incompatible with the current web email/password routes. Keep it isolated from production; it is not verification of the web email/password flow.
- Run the SQL checks in `supabase/test/customer-auth.sql` as the database owner in a disposable migrated database. They assert that Auth inserts create exactly the expected profile details, customer metadata cannot assign an administrator role, and legacy recovery grants are private, replaceable, expiring, and single-use.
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
