# Security Correction Report — MER-002 (Ver.0.10.0 candidate)

Status: **IMPLEMENTED · TESTED** (local) · Preview verification depends on environment variables (see §5).
Scope: `middleware.js` (Vercel Routing Middleware) and `tests/middleware.test.mjs`. No application secret is stored in the repository.

## 1. What changed

| Before (baseline `4c29f52`) | After (r14) |
|---|---|
| Password fell back to the literal `1124` when `DEMO_PASSWORD` was missing | **Fail closed.** If `DEMO_PASSWORD` (≥ 4 chars) or `DEMO_COOKIE_SECRET` (≥ 32 chars) is missing, every request gets a 503 "not configured" page. The log line names the missing variable only, never a value |
| Cookie value was derivable from the password, 7-day lifetime | Cookie `meranti_demo_session` = `v1.iat.exp.nonce.sig`, HMAC-SHA256 over the token and a password fingerprint. Fixed 12-hour lifetime checked on the server (`exp − iat` must equal 43 200 s) |
| No brute-force limit | 5 failed attempts per 5 minutes per client IP → HTTP 429 |
| Lenient body handling | Non-form / malformed bodies → 400; bodies over 2 KB → 413 |
| Redirect target from the request | Always `/` (no open redirect). `GET /__login` → 303 to `/` |
| Legacy cookie `meranti_demo_auth` accepted | Rejected and cleared |
| `/__build` public | Served only with a valid session |

Cookie attributes: `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=43200`. Responses from the gate carry `Cache-Control: no-store`. Comparison of password MACs and signatures is constant-time.

Rotation: changing `DEMO_PASSWORD` or `DEMO_COOKIE_SECRET` invalidates every existing session (both are inside the signature).

## 2. Tests (executed)

`node tests/middleware.test.mjs` → **33 / 33 PASS** (results in the console log of the release run). Covered: SEC-01a–f fail-closed cases (missing / short password, missing / short secret, both missing, no fallback string in source), old password `1124` rejected, wrong password, correct login and cookie attributes, token format, pass-through with a session, protected asset without a session, tampered signature, tampered expiry, forged token, expired session, password rotation and secret rotation revoke sessions, legacy cookie rejected, `/__build` with and without a session, logout, rate limit and a second IP unaffected, JSON body 400, oversized body 413, no open redirect, `GET /__login`, no secrets in `public/`.

## 3. What this is not

* Not user authentication. Everyone who knows the shared demo password sees the same synthetic demo. Inside the app, persona switching is a **demo perspective**, not identity.
* The rate limiter is per serverless instance (in-memory). It slows guessing but is not a distributed limiter.
* Client-side authorization (`mxCan`) protects the demo's business rules in the browser only. A production service must enforce the same matrix on the server (see PRODUCTION_READINESS_GAP_REGISTER).

## 4. Threat-model delta

| Threat | Baseline | r14 |
|---|---|---|
| Missing env var exposes the demo with a known password | Open | Closed (503) |
| Cookie forgery from the password | Possible | Requires the 32+ char secret |
| Indefinite sessions | 7 days, client-set | 12 h, server-checked |
| Online guessing | Unlimited | 5 / 5 min / IP / instance |
| Open redirect after login | — | Not possible |

## 5. Deployment requirement (blocking for Preview and Production)

Set in Vercel → Project → Settings → Environment Variables:

| Variable | Scope | Rule |
|---|---|---|
| `DEMO_PASSWORD` | Preview (now) and Production (before any merge) | ≥ 4 characters; do not reuse `1124` |
| `DEMO_COOKIE_SECRET` | Preview and Production | ≥ 32 random characters, e.g. `openssl rand -hex 32` |

Until both exist in a scope, that scope shows the 503 configuration page **by design**. Production is untouched by this branch; if `main` were merged without the variables, production would also show 503.

## 6. CEO decision 2026-12-07: open demo by default (supersedes §5)

Ryo decided the demo needs **no password**. The gate now has two modes:

| `DEMO_PASSWORD` | `DEMO_COOKIE_SECRET` | Behaviour |
|---|---|---|
| not set | (ignored) | **Open**: no password page; all pages served with `noindex` / `no-store`; `/__login`, `/__logout` return to `/` |
| set | ≥ 32 chars | Gated as described in §1 (signed 12 h sessions, rate limit) |
| set | missing / short | Fails closed (503) — a half-configured gate never opens |

There is still no built-in default password. Anyone with the URL can open the demo, so it must contain synthetic data only; in-app persona switching remains a demo perspective, not authentication. Tests: OPEN-01…03 plus the remaining gate checks (`node tests/middleware.test.mjs`, 33/33).

Production note: if the production project has `DEMO_PASSWORD` set from earlier, merging keeps a password (and would need `DEMO_COOKIE_SECRET`); delete `DEMO_PASSWORD` there to make production open as well.
