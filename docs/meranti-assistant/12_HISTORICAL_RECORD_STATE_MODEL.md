# 12 — Historical record state model (P0-01)

| # | Question | Where it is stored | Values |
|---|---|---|---|
| 1 | Was it imported into MERANTI? | `internalStage` / `status` | `Historical record (imported)` (read-only; not in `RS_EDITABLE`) |
| 2 | What status does the source claim? | `historical.originalStatus` | copied verbatim, e.g. "Certified (historical record, simulated)"; `Unknown` if absent |
| 3 | Is that claim verified? | `historical.verification`, `externalStatus` | `Unverified`; `External status unverified — source states: …` |
| 4 | MERANTI review / publication | `historical.reviewedBy`, `publishedBy`, `importSession`; Review Inbox rows | QA/HE review signature, HE publication |
| 5 | Official certification status | `historical.officialStatus` | always `Not verified — MERANTI does not hold an official certification status…` (never set from fictional data) |

Also kept: `historical.sourceType` (`mye` simulated / `archive` fictional), `sourceLabel`, `sourceRef`, `importedAt`, `importedBy`, `simulated:true`, `provenance.snapshot` (full source record), application `history`, audit `APP_RETRIEVED`.

Behaviour: listed in Application Management (badge "Historical record (imported)", notice panel on the record); locked for editing, internal submission, filing and e-Cert simulation; accepted as a **renewal baseline** and as the "already in MERANTI" retrieval source; duplicate import blocked by `provenance.ref`.

Compatibility: native `Filed (external)` records (manual filing or simulated handoff) are unchanged. Records created by the earlier Assistant version (`Filed (external)` + `filing.mode = 'historical'` + `provenance.snapshot`) are migrated on first access: stage re-labelled, the old filing object kept as `historical.legacyFiling`, a `STATUS_SEMANTICS_CORRECTED` history entry and one `ASSISTANT_HISTORICAL_STATUS_MIGRATED` audit event added. No id, history entry or audit event is removed. Downstream checks updated: renewal baselines, retrieval source, `asStageOf`, stage filter list (`RS_STAGES`), stage badge and next action.
