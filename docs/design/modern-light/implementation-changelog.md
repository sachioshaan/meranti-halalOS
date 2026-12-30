# Implementation changelog — Modern Light

| Area | Change | File / block |
|---|---|---|
| Tokens | Foundation, semantic and component tokens; legacy names aliased | `public/index.html` `<style id="meranti-modern-light">` |
| Theme hook | `data-theme="modern-light"` on `<html>`; all rules scoped to it | `<script id="meranti-modern-light-shell">` |
| Shell | New `shell()` markup: light sidebar, outline SVG icons, collapsible rail, phone drawer, calmer header, dashed demo-role control | same script |
| Page header | Group eyebrow visually hidden (breadcrumb shows it), 28 px title, subtitle | CSS |
| Dashboard | Greeting from the demo identity's first name; compact KPI cards | `head()` wrapper + CSS |
| Demo disclosure | Global demo bar text now lists every limit; repeated page notice hidden | shell + CSS |
| Components | Buttons, inputs, tables, status pills, cards, tabs, notices, modal, toast, login, onboarding | CSS |
| Accessibility | Min 12 px text; grant-expiry label associated (`for="v02-expiry"`); reduced-motion support | CSS + one attribute |
| i18n | BM draft strings for new shell copy (native review required) | `MS_DICT` additions |
| Tests / CI | `tests/modern-light.e2e.mjs` (12 checks), `npm run test:modern-light`, added to PR CI | tests, package.json, workflow |
| Docs | 10 documents + real before/after screenshots | `docs/design/modern-light/` |
Not changed: business logic, permissions, workflows, data model, persistence, audit events, AI logic, navigation IA, onboarding steps.
