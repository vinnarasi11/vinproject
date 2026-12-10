# Invite Studio development progress

## Repository audit

| Phase | Baseline found in the repository | Work or verification still required |
| --- | --- | --- |
| 2.4 Customer authentication | Native phone/password form, Supabase SSR session cookies, authenticated dashboard, personalized greeting, profile creation trigger | Split routes, complete registration, isolate unverified signup, add customer profile and settings, verify on an isolated stack |
| 2.5 Administrator security | Separate email/password login, role lookup, role checks on selected APIs | AAL2, role matrix tests, and policy verification |
| 2.6 Invitations | CRUD APIs, idempotent draft creation, revision checks, and dashboard RPC | Runtime checks, template-version preservation, pagination, and RPC validation parity |
| 2.7 Media | Private bucket migration, Sharp upload pipeline, cover/background IDs and cleanup queue | Galleries, expiry and access checks, duplication and browser tests |
| 2.8 Publishing | Public tokens, snapshots, public rendering, publication transitions and link copying | Published drafts and republishing, revocation, PINs, lifecycle dates, sharing and browser checks |
| 2.9 Guests | Supabase-backed RSVP form, owner views, consent capture and CSV | Idempotency, updates and cancellation, abuse protection, pagination and privacy tests |
| 2.10 Analytics | Workspace RPC and database-backed moderation | Remaining analytics, customer moderation, role/template management and audit coverage |
| 2.11 Responsive UI | Existing lavender design and responsive components | Comprehensive accessibility, localization, device and route audit |
| 2.12 Release verification | Versioned migrations and an existing build and lint setup | RLS and storage audits, test suites, dependency review and release checks |
| 3 SMS and reminders | Reminder rules, consent, and job-related tables | SMS provider and approval, OTP, recovery, worker, retries and notification analytics |
| 4 Production | Health endpoint and deployment notes | Environment, migration and credential setup, deployment approval, domain, monitoring and acceptance |

Phase order follows the requested checklist. Checks against a hosted schema in a rollback-only transaction establish SQL behavior without applying release migrations. Device tests and live registration require a controlled development environment.

## Phase 2.4 execution

| Item | Status | Evidence or remaining check |
| --- | --- | --- |
| 2.4.1 | Verified | Customer sign-in uses native phone and password. Chromium checked the customer form; the same Supabase credential flow was smoke-tested in the previous pass. |
| 2.4.2 | Verified | Hosted Auth settings confirmed Phone Auth is enabled and self-registration is disabled. The local CLI configuration passed validation. |
| 2.4.3 | Verified | Separate login and signup routes built and navigation between routes passed a Chromium smoke test. |
| 2.4.4 | Implemented, local E2E pending | Registration collects name, country code, mobile number, optional contact email, password, and confirmation. Schema tests passed; real local signup is pending. |
| 2.4.5 | Verified | Chromium confirmed the sign-in default at 320, 768, and 1440 px; signup uses the same country-code input. |
| 2.4.6 | Verified | Validation tests passed; Chromium confirmed the visibility control. |
| 2.4.7 | Verified | Credentials use the native Supabase Auth sign-up and password change APIs. Migration 009 only adds a contact email profile column. |
| 2.4.8 | Verified in rollback test | Creating an Auth user generated a UUID-linked profile with the submitted name and optional contact email. |
| 2.4.9 | Verified in rollback test | Contact email is separate from the Auth identity email and profile fields are scoped to the user UUID. |
| 2.4.10 | Verified in build and route smoke | Schemas, types, services, store hydration, and route guards compile. Anonymous profile and settings requests redirect to sign-in. |
| 2.4.11 | Implemented, local E2E pending | Both logout controls call Supabase Auth. Session persistence and logout are in the opt-in Playwright test. |
| 2.4.12 | Implemented, local E2E pending | Greeting reads the saved profile name, and existing customers can add a name to their account. |
| 2.4.13 | Implemented, local E2E pending | Header shows an owner-only profile picture or initials and a profile link. Avatar ownership passed a rollback policy test. |
| 2.4.14 | Verified in build and route smoke | My Profile and Account Settings are protected and appear in the build route manifest. |
| 2.4.15 | Implemented, local E2E pending | Profile supports name, non-login contact email, image upload, and language. Owner edits and avatar access rules passed SQL checks. |
| 2.4.16 | Implemented, local E2E pending | Password update passes the current password to Supabase and retires other sessions after success. Local Auth requires the current password. Enable the same enforcement in hosted Auth before releasing account settings. |
| 2.4.17 | Implemented, local E2E pending | New invitations prefill the saved customer name. The field stays editable and saved drafts restore their existing host. |
| 2.4.18 | Verified by migration review | The migration preserves existing UUIDs, Auth email identities, and invitation ownership. Existing email-only customers can be provisioned a phone credential on their existing account. |
| 2.4.19 | Verified in rollback test | Duplicate phone identifiers were rejected. Cross-customer profile reads, writes, and avatar uploads were denied. |
| 2.4.20 | Blocked | Registration, subsequent login, password change, logout, and session persistence need the running isolated Supabase stack. Docker and Podman are unavailable on this machine. |

### Phase 2.4 verification results

- ESLint, TypeScript, production build, and six Vitest tests passed.
- Chromium passed sign-in, the production registration gate, and anonymous route protections at widths 320, 768, and 1440 px. The build emitted the pre-existing multiple-lockfile workspace warning.
- Rollback-only checks passed for profile creation, optional contact email, duplicate phone constraints, authenticated ownership, and avatar policy isolation.
- Playwright discovers the opt-in lifecycle test in `tests/e2e/customer-account.spec.ts`. The authenticated lifecycle run remains pending.
- Hosted Supabase verifies `disable_signup=true` with the Phone provider enabled. Phone confirmation was restored. Existing accounts were preserved. No application deployment or hosted schema migration was performed.

### Resume Phase 2.4

On a disposable local Supabase stack, apply the repository migrations and start Next development with the local Supabase URL and `ALLOW_UNVERIFIED_PHONE_SIGNUP=true`. Run `npm run test:e2e` with `INVITE_TEST_LOCAL_AUTH=true` and `INVITE_TEST_MOBILE` set to an unused reserved number matching `20255501xx`. The test intentionally creates a fixture in the disposable stack. Run the authenticated avatar upload check there as well. Phase 2.5 is waiting for this verification gate.


## Hosted authentication verification gate

**Status: BLOCKED.** A dedicated hosted Supabase project and its test-only credentials have not been supplied. The guarded launcher intentionally exited before starting a server or making a Supabase request. This supersedes the earlier container-only blocker. Docker and Podman remain unnecessary for the hosted run.

| Scope | Implemented or verified | Remaining |
| --- | --- | --- |
| Test isolation | `.env.test.example`, exact project-reference checks, known production denial, service-only marker, separate loopback app process, browser network restrictions, and run-owned fixture cleanup. Unit tests confirmed missing configuration and the known production project are rejected. | Apply the test-only guard and configure the no-delivery SMS hook on the separately approved hosted test project. |
| Customer auth | Playwright covers native phone registration and test OTP, duplicate registration, password sign-in, profile creation/editing, current-password validation, logout, and persistence across reload. | Execute the suite after the hosted project is configured. |
| Phase 2.5 admin auth | Kept email/password as the first factor. Added authenticator setup and TOTP challenge, AAL2 checks for protected pages and admin APIs, and migration 010 for AAL2 enforcement on admin analytics and moderation RPCs. Moderator and Analyst enter their assigned views; account/template mutations remain Super Admin only. | Verify all three accounts, MFA challenges, API restrictions, and protected routes against the hosted project. |
| Cross-customer isolation | Hosted suite checks direct profile reads and writes, invitation reads and deletes, and customer denial on administrator endpoints. | Execute the authenticated checks. |
| Phase 2.6 duplication | Migration 011 copies the source draft's exact template version, agenda sessions, presentation data and language/timezone while retaining a separate invitation identity. Media IDs are omitted from copies because those assets belong to the original invitation. | Run the migration and duplication regression against the isolated test project. |
| Phase 2.7 media | The editor renews preview URLs before expiration and on return to a visible stale tab. Media listings batch-sign paths instead of issuing one request per image. IDs remain the persisted representation. | Verify expiry, upload and storage cleanup against the isolated project. Gallery management and media-copy behavior remain pending. |

### Checks from this pass

- ESLint, TypeScript typecheck, the Next.js production build, and nine Vitest tests passed. The pre-existing multiple-lockfile workspace warning still appears during builds.
- Playwright discovered the local and hosted specifications. Neither authenticated lifecycle was executed because a dedicated test stack is unavailable.
- The hosted runner failed closed with the expected missing `.env.test.local` message. No hosted test project was created, no SMS was sent, and no production data or configuration was changed.
- Follow [Hosted Supabase authentication verification](docs/HOSTED_AUTH_TESTS.md) for the exact migrations, dashboard options, environment variables, and safe fixture handling. Return to the gate and require a passing authenticated run before production deployment.

## Phase 2.6 through 2.8 development checkpoint

| Phase | Implemented | Verified locally | Pending or blocked |
| --- | --- | --- | --- |
| 2.6 Invitation CRUD | Transactional create receipts, safe replay of committed autosaves, revision checks for concurrent edits, reconnect recovery, direct RPC payload validation, and owner-scoped keyset pagination. The dashboard displays 24 invitations per page and searches across the loaded results. | Disposable PostgreSQL assertions covered identical and divergent retries, ownership checks, stale writes, and tied pagination cursors across owners. The cursor query returned 100 results in about 1 ms on the embedded 2,500-event fixture. | Hosted authenticated Playwright covers simultaneous creates and edits plus a response dropped after the database save. It has not run. Hosted query plans and timing remain unmeasured. |
| 2.7 Invitation media | Cover, background, and ordered galleries persist media IDs. The editor supports replacing and removing images and retains signed preview renewal. Duplicates keep the source template version and receive separate media IDs with shared immutable files. Cleanup preserves referenced files and queues deletion after the last reference. Old unattached uploads are swept during application activity. | Disposable PostgreSQL assertions covered gallery access, duplication, shared-file cleanup, abandoned upload queuing, and deletion protection for published snapshot media. | Live Supabase Storage, signed URL renewal, and authenticated editor checks on mobile and laptop remain blocked by the separate test project. Cleanup is activity-driven. |
| 2.8 Publishing and sharing | Publish and republish use transactional snapshots. Owners can edit a draft while the current snapshot is live, unpublish, archive, restore, set an optional PIN, and revoke a link by replacing it. The public page and image route check current publication or guest authorization. Sharing includes QR, WhatsApp, SMS, and native share when supported. Guests can open directions and add events through Google Calendar or an ICS download. | Disposable PostgreSQL assertions covered snapshot isolation, incomplete publication rejection, republishing, archive and restore, PIN unlock, and revocation of links and guest sessions. Calendar URL encoding and timezone conversion passed Vitest. Chromium verified the public page and PIN prompt at 320, 768, and 1440 px, plus wrong-PIN rejection, unlock, and media access against a loopback Supabase stub. | Hosted browser, live media access, authenticated dashboard layouts, and native sharing on supported devices remain pending. |

Migrations 013 through 017 were exercised against disposable embedded PostgreSQL with Supabase Auth and Storage schema stand-ins. The rollback assertions are in `supabase/test/invitation-workflows.sql`. Apply and verify the migrations on the isolated hosted project before release. They have not been applied to production.

**Hosted authenticated Playwright remains blocked.** The launcher exits before starting the app or calling Supabase because `.env.test.local` is missing. Once the separate project and test-only credentials are available, follow [Hosted Supabase authentication verification](docs/HOSTED_AUTH_TESTS.md) and require a successful run before production deployment.

### Verification results

- Eleven Vitest tests, ESLint, TypeScript typecheck, and the Next.js production build passed.
- Playwright discovered the hosted and local authentication specifications. The hosted launcher returned its expected missing-configuration blocker.
- The production build still reports the pre-existing workspace lockfile warning. Responsive smoke results above cover the public invitation and PIN screens. Authenticated editor and dashboard responsiveness still need hosted verification.

### Dashboard navigation follow-up

- Templates now opens inside the customer dashboard. Choosing a template opens Event Details in the dashboard editor.
- Events lists saved details from the customer's invitations. Create event opens Event Details with an available template selected. Customers can change the template before the draft is saved.
- The landing-page sign-in action reads “Sign in to get started.” The hosted Playwright specification includes the dashboard navigation flow and remains blocked by the test-project configuration.
