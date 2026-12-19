# M&M Burger

Online-ordering application for M&M Burger in Dortmund, built with Next.js, TypeScript, Tailwind CSS, and Supabase.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template and add your local credentials:

   ```bash
   cp .env.example .env.local
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000).

## Checks

```bash
npm run lint
npm test
npm run format:check
npm run build
```

`.env.local` is ignored by Git. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only.

## Authentication setup

Email/password and magic-link authentication use the callback route at `/auth/callback`. In the hosted Supabase Dashboard under **Authentication → URL Configuration**, set:

- Site URL: the value of `NEXT_PUBLIC_SITE_URL`
- Redirect URL for local development: `http://localhost:3000/auth/callback`
- Redirect URL for production: `https://YOUR_DOMAIN/auth/callback`

Email confirmation, magic-link, and recovery emails must remain enabled in Supabase Auth. The local callback URLs are already included in `supabase/config.jsonc`.

Set the same password policy manually in **Supabase Dashboard → Authentication → Sign In / Password security**: minimum length 8, with lowercase letters, uppercase letters, and symbols required. This dashboard policy cannot be changed by application code. Enable leaked-password protection as an additional recommended safeguard if it is available on the project plan.

## Privacy and external content

The application currently loads no analytics, tracking, external maps, embeds, or runtime third-party fonts. `next/font` bundles the selected fonts with the deployment. Only essential authentication cookies and the documented local device storage are used before/without optional consent. Keep this inventory and the legal templates reviewed by a qualified professional before launch.

## Customer images

The homepage hero currently uses `public/placeholders/hero-wide.svg`. Replace that
file at the same path to change the hero without touching page code, or update the
`src` in `app/page.tsx` when moving to a differently named asset. Keep the wide
aspect ratio and optimize the replacement before deployment.

Menu photos come from uploads in **Admin → Speisekarte → Artikel** and are stored
in the Supabase `menu-images` bucket. Customer cards render those URLs through the
shared `MenuImage` component. Until a photo is uploaded, they show the decorative
local asset `public/placeholders/menu-item.svg` with no network request.

## Supabase database

Migrations live in `supabase/migrations`. The primary location and real menu are versioned there; `supabase/seed.sql` is intentionally empty until separate local-only fixtures are needed.

### Run locally

Docker Desktop or Podman must be running:

```bash
npx supabase start
npx supabase db reset
npx supabase gen types --lang typescript --schema public > src/types/database.types.ts
```

`db reset` recreates the local database, applies every migration, and then runs the seed.

### Apply to a hosted Supabase project

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --remote --dry-run
npx supabase db push --remote
npx supabase gen types --lang typescript --schema public --remote > src/types/database.types.ts
```

Do not use `--include-seed` for production menu data; the versioned menu migration is applied by the standard push.

### One-time owner bootstrap

After the first owner signs up, promote that account once from the Supabase SQL Editor. Replace the email before running:

```sql
update public.profiles
set role = 'owner'
where id = (select id from auth.users where email = 'owner@example.com');
```

Future role and branch assignments can then be managed by that owner under RLS.

## Transactional email (Resend)

Order emails are written to a database outbox in the same transaction as the
order/status change. An immediate background attempt sends them through Resend;
the protected cron route retries failures. Stable idempotency keys prevent a
retry from creating a second email.

Configure these values locally and in Vercel:

```bash
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL="M&M Burger <bestellung@YOUR_DOMAIN>"
CRON_SECRET=A_LONG_RANDOM_SECRET
```

`RESEND_FROM_EMAIL` must use a domain verified in Resend. If a location has an
email address, that address also receives the optional internal notification
for each new order. The cron in `vercel.json` runs every minute and therefore
requires a Vercel plan that supports per-minute cron jobs. Vercel automatically
sends `Authorization: Bearer CRON_SECRET` to the route.

### Sender-domain DNS records

Add the exact values shown under **Resend → Domains → your domain**. Resend
normally provides these records (the generated/region-specific values must be
copied from the dashboard):

| Type | Host/name           | Value                                               | Priority |
| ---- | ------------------- | --------------------------------------------------- | -------- |
| TXT  | `resend._domainkey` | The DKIM public key from Resend                     | –        |
| MX   | `send`              | The Resend/Amazon SES feedback host shown in Resend | `10`     |
| TXT  | `send`              | `v=spf1 include:amazonses.com ~all`                 | –        |

DMARC is recommended as an additional TXT record at `_dmarc`; start with a
monitoring policy appropriate for your domain and tighten it after reviewing
reports. DNS verification may take some time after the records are published.

Resend references: [domain setup](https://resend.com/docs/dashboard/domains/introduction),
[idempotency keys](https://resend.com/changelog/idempotency-keys), and
[DMARC guidance](https://resend.com/guides/email/deliverability/why-emails-go-to-spam).

## Restaurant setup for new-order alerts

Use one dedicated tablet or phone with the live order board open. Tap **Ton aus - hier
tippen**, set the alert volume, keep the device volume up, and turn silent mode off.
When supported, the board requests a screen wake lock while sound is active.

Mobile browsers cannot reliably play audio while a phone is locked, the browser
is suspended, or the board is in a background tab. Keep the board visible and
the device connected to power during service. The optional internal new-order
email sent to the location email address is the backup notification channel; it
does not replace the open live board.
<!-- End. -->
