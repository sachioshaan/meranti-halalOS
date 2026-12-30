# Engineering Report — Public Demo Corrections (r11)

Scope: MERANTI Public Demo Engineering Correction Prompt, P0 items first (approved order: technical corrections, then the UI/UX overhaul as a separate change). Branch `claude/project-thread-7nr1is`, Vercel **Preview only**. Base: `main` @ `d927d36`.

## Executive summary

The demo no longer damages its own sample companies when someone registers, and the selected company is no longer enough to act for it. Every registration now gets its own organization, facility, demo user and membership. One authorization function (`mxCan`) backs every workflow action and every navigation decision. Documents have 15 editable types, provenance, and four separate review states. The public demo stopped loading third-party OCR scripts, ships a Content-Security-Policy, limits file intake and no longer asks for a password. Each starting path ends in a concrete first business action stored in the same task list the dashboard uses. 76 automated browser checks and 9 gate checks pass (actual results in `tests/results/latest.md`). Visual styling is unchanged.

## Implemented corrections (issue → code)

| Prompt § | Issue | Change |
|---|---|---|
| 2 | Audit | `docs/CURRENT_IMPLEMENTATION_AUDIT.md` |
| 3 | Registration reused and wiped `BUY-B` / `SUP-A` | `r08Provision` → `mxProvision`: new `ORG/FAC/USR/MEM` ids; nothing deleted; second registration archives the first |
| 4 | Role + selected org = authorization | `mxCan`, membership check in `v02Act`, `v06AllowedTab`, v095 intake, Agent; company switch changes identity (`mxActAs`); new Buyer B personas; operator separated |
| 4 | 31 hard-coded buyer lists, supplier literals | `mxBuyerOrgs()`, `mxIsSupplier()`; supplier checks by product owner; `v02Revise` limited to owning supplier |
| 5 | Password requested; verification looked real | Removed; labelled simulated; warning before registration |
| 6 | Classification limited to fixtures | `MX_DOC_TYPES` (15), `mxClassify`, editable select, unknown stays unknown; provenance fields |
| 7 | Single "Approved" state; regex dates | `mxRowStates` (extraction / data review / evidence / publish); `mxValidDate`; expired flagged |
| 8 | Publish safeguards | Reviewer authorization, ownership, stale-review signature, duplicate publish, re-validation (rollback/dependency rules preserved) |
| 9 | Generic orientation task in a separate list | Track-specific first actions in `D.v02.tasks`; activation states |
| 11 | CDN OCR, no CSP, weak file checks, raw text persisted | No third-party scripts; CSP + security headers; `mxCheckFile`; 600-char excerpt; reset button; build endpoint |
| 12 | Disconnect deleted verified data | "Simulated connection", record counts, disconnect keeps verified rows and history, no duplicate on reconnect |
| 13 | Agent access by org list | `agent.use` + buyer membership |
| 0.3 | Version ambiguity | Build panel: product demo label, onboarding module, commit, environment, build id |
| — | Reload crash (`v05Home is not defined`) | Removed premature `render()` |

## Preserved existing functions

Verified by automated tests: registration/onboarding (A*), company & facility setup, data intake and staging (B*), human review and publish/rollback (C*), dashboard, Halal OS views (OS-02: home, applications, records, renewals, audit board, training, onboarding, work, request, impact, review), MERANTI Connect Request → Evidence → Grant → Delivery → Mapping → Impact → QA → HE (E07), BOM change impact (E06), grant scope and revocation (CN-02, D05), connected review and derived tasks (P1-01…06), Agent Projects (P1-07), EN/JA switching (unchanged code paths).

## Architecture changes

* One shared domain module (`meranti-core`, `meranti-core-journeys`) loaded first; existing functions call it. **No new override layer**; edited functions were changed in their effective definition.
* State ownership: `D.tenancy` (identity/tenancy, new, authoritative), `D.v02` (business domain, authoritative), `D.v02.migration` + `D.registration` + `D.v095` (staging/derived). See `docs/DATA_MODEL.md`.
* Permission decisions centralized in `mxCan`; audit events for every denial.

## Security improvements

Implemented vs planned are listed separately in `docs/SECURITY_ARCHITECTURE_AND_THREAT_MODEL.md`; production gaps in `docs/PRODUCTION_READINESS_GAP_REGISTER.md` (5 blockers before any real customer data: authentication, server-side tenancy, persistence, file pipeline, audit log).

## Test results

`node tests/middleware.test.mjs` → **9 / 9**. `node tests/serve.mjs 8096 & BASE=http://localhost:8096/ node tests/demo.e2e.mjs` → **76 / 76** (runs under the production CSP). Per-test details with expected/actual, environment, commit and date: `tests/results/latest.md` / `latest.json`. Screenshots: `tests/results/screenshots/`.
Not run: real-device mobile testing, screen-reader testing, load testing, tests against the deployed Preview (requires Vercel sign-in from the test machine).

## Known limitations

`docs/KNOWN_ISSUES_AND_DEFERRED.md` — notably OCR off in the public demo, no Excel import, partial activation states, no Malay yet, `'unsafe-inline'` in CSP.

## Brand / Creative dependencies

`docs/BRAND_INTEGRATION_READINESS.md` — no visual redesign done; token/component mapping prepared.

## Product / CTO recommendations

1. Start the UX phase (task-first dashboard, request-centric Connect, data onboarding wizard) on top of this branch.
2. Decide the conditional cells of the permission matrix and the "expiring soon" window.
3. Begin the production backend design with the five blockers (G01–G05) before any pilot with real documents.
4. Move tests into CI so every PR runs them.

## CEO decisions required

1. Approve promoting this Preview to Production (merge to `main`).
2. Approve or amend the permission matrix (conditional cells).
3. Confirm OCR stays off in the public demo (fictional samples only) until the production file pipeline exists.
4. Confirm whether the shared demo password should become mandatory via Vercel env (remove the `1124` fallback).

No new commercial version, production security approval, regulatory claim or customer-data permission follows from this work.

---

### 日本語サマリー

新規登録で既存のサンプル企業を上書き・削除していた問題を直し、登録ごとに専用の組織・拠点・利用者・所属を作るようにしました。権限は「所属＋役割＋操作＋対象組織」で一か所（`mxCan`）から判定します。書類は15種類に分類でき、出所と4つの状態（抽出・データ確認・証拠評価・登録）を分けて表示します。公開デモでは外部OCRスクリプトの読み込みを止め、CSPを追加し、ファイル制限とパスワード不要化を行いました。3つの開始パスそれぞれに最初の業務を用意しています。自動テストは76/76と9/9が通過しています。見た目は変えていません。本番反映には承認が必要です。


---

## Ver.0.10.0 candidate (r14) update — 2026-12-07

Status: PROPOSED (Preview only, CEO approval pending). Branch `claude/v0-10-0-1796634788`. Full report: [docs/v0.10.0/IMPLEMENTATION_REPORT.md](v0.10.0/IMPLEMENTATION_REPORT.md).

* The `1124` password fallback described above is **removed** (MER-002). The gate fails closed without `DEMO_PASSWORD` and `DEMO_COOKIE_SECRET`.
* The r12/r13 UX wrappers were replaced by one module (`meranti-v010`) wired in place; see ADR-001.
* Test results at this revision: gate 33/33, regression 95/95, v0.10.0 acceptance 82/82 (see TRACEABILITY.md).
