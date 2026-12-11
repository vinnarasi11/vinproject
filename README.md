This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Customer and administrator setup

- Apply migrations in order. For an existing hosted database, verify its migration history first. Apply migration 012 before deploying the email-and-password admin sign-in flow.
- Customer sign-in is at `/login`, registration at `/signup`, and SMS password recovery at `/forgot-password`. Configure phone confirmation and SMS delivery for hosted registration, and apply migration 019 for password recovery. See [Customer authentication setup and testing](docs/CUSTOMER_AUTH.md).
- Apply [migration 004](supabase/migrations/004_account_sign_in_state.sql) to backfill and maintain each account's latest successful sign-in in the server-only account_sign_in_state table. Supabase Auth stores the phone and password hash in auth.users.
- Enable **Require current password** in hosted Supabase Auth before exposing the account settings pages. The checked-in CLI configuration enables it locally.
- Set `SUPABASE_SERVICE_ROLE_KEY` in the server environment for administrator management, published image delivery, and Storage cleanup. Keep it out of public environment variables.
- Open /admin directly and sign in with an existing Super Administrator account. Administrator sign-in uses its existing email and password.
- To give an existing email-only customer phone access, edit the same account in Users and set a phone number and password. Their invitations stay attached to their account.
- Apply migration 018 to restrict catalog reads to signed-in accounts. Templates added in the administrator's Templates section appear in the customer dashboard and invitation builder.
- Set `INVITE_SUPPORT_EMAIL` to the public support address before building the app to enable the landing page's Contact Us email link.

## Hosted authentication tests

See [Local and isolated tests](docs/CUSTOMER_AUTH.md#local-and-isolated-tests) for the test project setup and fixture safety.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
