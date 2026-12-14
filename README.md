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

## Supabase database

Migrations live in `supabase/migrations`, and local example data lives in `supabase/seed.sql`. The seed contains only `[DUMMY]` products priced at `0` cents. Ordering is enabled for the Mengede example branch and paused for the second example branch.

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

The seed is not pushed by the standard command. To add the clearly labeled example data intentionally, run:

```bash
npx supabase db push --remote --include-seed
```

### One-time owner bootstrap

After the first owner signs up, promote that account once from the Supabase SQL Editor. Replace the email before running:

```sql
update public.profiles
set role = 'owner'
where id = (select id from auth.users where email = 'owner@example.com');
```

Future role and branch assignments can then be managed by that owner under RLS.
