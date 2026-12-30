# UI refinement changelog — M309

| Change | Files | Visual impact |
|---|---|---|
| Eyebrow "AI HALAL / …" → "MERANTI / <group>" (also modal "MERANTI · DEMO") | public/index.html (`head`, modal) | text only |
| Screen-specific H1 and organization-workspace subtitle | `head` override in meranti-m309-core | text only |
| Sidebar footer "Demo Specification Ver.0.7" → "MERANTI · Synthetic demo build" | shell | text only |
| Canonical navigation groups and labels (EN/JA, BM draft) | `mxNav` override, `MS_DICT` | menu order/labels |
| Review Inbox and Import History screens using existing card/table/pill components | meranti-m309-core | new screens |
| One canonical token block (same values) + radius/warning tokens | meranti-m309-styles | none |
| Warning pill foreground #a26a1d → #7a5215 (AA contrast) | meranti-m309-styles | slightly darker text on warning pills |
| Five-stage onboarding bar and activation list | meranti-r15-studio | onboarding header |
Not changed: logo, colours of primary UI, typography, layout grid.
