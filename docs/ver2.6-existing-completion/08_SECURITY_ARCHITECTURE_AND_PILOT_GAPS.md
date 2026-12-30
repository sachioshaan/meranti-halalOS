# 08 Security, architecture and Pilot gaps

| Topic | State |
|---|---|
| Permission checks | Inside each command, not only on buttons. Unknown action, company, identity or inactive membership is refused |
| Where they run | In the browser. A person with developer tools can change the data. This is a demo control, not security |
| Content security policy | `vercel.json` unchanged. `unsafe-inline` is still needed by the older pages |
| Outside requests | None in any test group. Official links open only when a person clicks |
| Public files | The gate test searches for passwords, prices, competitor data and internal names. None found |
| Overrides | 102 names redefined 169 times (Ver 2.5: 80 and 132). The debt grew, because working code was left in place |
| Dependencies | `npm audit` runs in CI as a report |

**Older deployments.** Vercel keeps earlier deployments under their own links, and Git keeps earlier code. Material removed from the public files in Ver 2.5 may still exist there. Recommendation for the administrator: restrict old deployment links in Vercel (Deployment Protection), then decide on deletion. Nothing was deleted or changed.

**Before real customer data:** server sign-in and permission checks, database with company separation, append-only log, document quarantine and scan, encryption, backup and restore test, privacy, security and halal reviews, written retention rules, incident handling. Until then: **NO GO** for real data. The design is updated with Ver 2.7.
