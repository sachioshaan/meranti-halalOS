# MERANTI web (rebuild, slice 1)

Next.js 16, TypeScript, Supabase (Postgres, Auth). Synthetic data only. See `../../docs/DECISIONS.md` and `../../docs/REBUILD_MATRIX.md`.
The legacy demo (static, browser-local) remains at the repo root and is not changed by this app.

## Run locally
```bash
cd apps/web
npm ci
cp ../../.env.example .env.local   # fill NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from your DEV project
npm run dev
```
Without the Supabase variables the sign-in page shows setup guidance and the app does not crash.

## Database (you run these on the DEV project)
1. SQL editor or `supabase db push`: `supabase/migrations/*.sql` in order (currently 8 files, 20261230000001 to 20261230000008).
2. `supabase/seed.sql` (fictional organizations and facilities).
3. `MERANTI_ENV=dev ... npm run seed:personas -- --yes-dev` (see the script header) to create the persona users.

## Checks
`npm run lint`, `npm run typecheck`, `npm test` (i18n parity and 35 database policy tests on real Postgres via PGlite), `npm run build`.
The PGlite tests prove the SQL and RLS logic; they do not replace a run on a real Supabase project.

## Vercel
`apps/web/vercel.json` pins the framework and build commands. It is needed because the repo root still holds the legacy demo's `vercel.json` (`framework: null`, empty build command, output `public`). When Vercel used that file, the project deployed a static folder and every page returned 404 (diagnosed from the build log: "Build Completed in 55ms", and `/file.svg` served while `/favicon.ico` did not).
This app lives in `apps/web`. Create a Vercel project for this repo with **Root Directory = `apps/web`**, and set the variables from `.env.example` for Preview and Development only.
