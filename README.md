# MERANTI demo (password protected, synthetic data only)

Static single-page demo (`public/index.html`) served on Vercel behind a server-side password gate (`middleware.js`, Vercel Routing Middleware). Production = `main`; every other branch gets a Vercel Preview.

- Default password: `1124`. To change it, set `DEMO_PASSWORD` in Vercel → Project → Settings → Environment Variables, then redeploy.
- Changing `DEMO_PASSWORD` (or `DEMO_COOKIE_SALT`) logs out everyone who entered the old password.
- Login lasts 7 days per browser. Log out at `/__logout`. `/__build` returns the deployed commit (after login).
- Pages send `noindex`, a Content-Security-Policy and other security headers (`vercel.json`); `robots.txt` blocks crawlers.

## Tests

```bash
npm ci                                   # @vercel/functions for the middleware test
node tests/middleware.test.mjs           # password gate + build endpoint
node tests/serve.mjs 8096 &              # serves public/ with the vercel.json headers (incl. CSP)
BASE=http://localhost:8096/ node tests/demo.e2e.mjs   # browser suite, needs the `playwright` package
```

Results are written to `tests/results/latest.md` (per-test expected/actual, commit, date) and screenshots to `tests/results/screenshots/`.

## Documentation

See [`docs/`](docs/): implementation audit, change log, permission matrix, onboarding journeys, data model, evidence state machine, publish/reversal spec, security & threat model, production gap register, known issues, brand integration note, demo script and the engineering report.

## Onboarding Studio v0.1 (`/onboarding/`)

A standalone onboarding prototype (synthetic data only) lives at `public/onboarding/`, served under the same site settings as the main demo
(open by default; the password page appears only if `DEMO_PASSWORD` is set): `https://meranti-demo.vercel.app/onboarding/`.
Docs, tests and the test report are in [`onboarding-studio/`](onboarding-studio/README.md). It does not touch the 0.9.5 demo.
