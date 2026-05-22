# HomeBite Monorepo

HomeBite is a trust-first, health-aware home-cooked meal platform with shared code across web and mobile.

## Project Structure

- `apps/web`: React + Vite web app
- `apps/mobile`: React Native + Expo app
- `packages/shared`: shared types, constants, and utility functions
- `supabase`: local Supabase config and SQL migrations

## Quick Start

1. Install dependencies:
   - `npm install`
2. Copy env template:
   - `copy .env.example .env.local` (Windows PowerShell: `Copy-Item .env.example .env.local`)
3. Start web:
   - `npm run dev --workspace @homebite/web`
4. Start mobile:
   - `npm run dev --workspace @homebite/mobile`

## Supabase Setup

Install the CLI first:

- [Supabase CLI install docs](https://supabase.com/docs/guides/cli)

Then run:

1. `supabase init`
2. `supabase start`
3. `supabase db push`

> If `supabase init` was already run, keep the existing `supabase` folder and only run start/push.

### Connect to Hosted Supabase Project

Your project reference is configured as:

- `qfkxilnbvipkbjuurexr`
- `https://qfkxilnbvipkbjuurexr.supabase.co`

After installing the CLI, run:

1. `supabase login`
2. `supabase link --project-ref qfkxilnbvipkbjuurexr`
3. `supabase db push`

For app env files, use:

- `SUPABASE_URL=https://qfkxilnbvipkbjuurexr.supabase.co`
- `VITE_SUPABASE_URL=https://qfkxilnbvipkbjuurexr.supabase.co`
- `EXPO_PUBLIC_SUPABASE_URL=https://qfkxilnbvipkbjuurexr.supabase.co`

## Environment Strategy

- Local development: `.env.local`
- Production secrets:
  - Supabase project secrets
  - GitHub Actions repository secrets
  - Vercel environment variables
  - Expo EAS secret env vars

## Upstash Redis

1. Create a Redis database in Upstash.
2. Copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` into `.env.local`.
3. Use `@upstash/redis` from Edge Functions for sessions/cache/rate-limits.

## Next Steps

- Add Supabase Edge Functions for QR generation, trust score, and Meal DNA updates
- Add full onboarding UI flows for web/mobile
- Add production RLS policies for inserts/deletes and role-based admin access
