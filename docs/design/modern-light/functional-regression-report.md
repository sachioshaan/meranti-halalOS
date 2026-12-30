# Functional regression report — Modern Light

Rule applied: presentation only. The new layer adds CSS, replaces the `shell()` markup function (same handlers: `go`, `switchUser`, `setLanguage`, `logout`; same ids/classes), wraps `head()` to add a greeting line, adds BM draft strings, and adds `for` to one label. No workflow, permission, data, persistence, audit or AI function was edited.

## Results on this branch (local, Node 22, Chromium, vercel.json CSP applied)
| Suite | Command | Result |
|---|---|---|
| Middleware gate | `npm run test:gate` | 33 / 33 |
| Regression (login, navigation, role/org switching, forms, applications, import, mapping, review, publish, Connect, grants, CAPA, onboarding, language, persistence) | `npm run test:regression` | 95 / 95 |
| v0.10 acceptance (scenarios A–G) | `npm run test:v010` | 82 / 82 |
| Studio-in-onboarding | `npm run test:studio` | 20 / 20 |
| M309 authz / IA / Data Management | `npm run test:m309` | 22 / 22 |
| Onboarding Studio unit | `npm run test:onboarding` | 39 / 39 |
| Onboarding Studio e2e | `node onboarding-studio/scripts/e2e.mjs` | 17 / 17 |
| **New** Modern Light presentation checks | `npm run test:modern-light` | 12 / 12 |
| **Total** | | **320 / 320** |

No existing test was changed. ML-06 verifies that collapsing the sidebar leaves the business state (`ai-halal-v06-data`) byte-identical.

## Manual / scripted interaction checks
- Keyboard: Tab order reaches demo controls, primary task, work items and KPI cards with a visible 2 px focus ring; Enter activates; the collapse button works by keyboard and collapsed icons expose accessible names.
- Mobile: menu button opens an overlay drawer, navigation closes it (v0.10 UX-01), touch targets 44 px (ML-10).
- Screen-reader testing with a real assistive technology: NOT PERFORMED.
