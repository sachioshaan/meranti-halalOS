# Onboarding → Dashboard flow, import/review/publish model, scheme applicability (MER-011, MER-012, MER-014, MER-015)

Status: **IMPLEMENTED · TESTED** except where marked SIMULATED or VALIDATION REQUIRED.

## 1. Three visible phases (7 internal steps)

```mermaid
flowchart LR
  subgraph P1[Stage 1 of 3 · Set up]
    S0[Account] --> S1[Verify (code 246810, simulated)] --> S2[Company, facility, scheme] --> S3[Purpose: existing / new / connect]
  end
  subgraph P2[Stage 2 of 3 · Bring data]
    S4[Start options: sample · import files · empty] --> S5[Review sections A–E]
  end
  subgraph P3[Stage 3 of 3 · Start work]
    S6[Activate] --> D[Dashboard: Today's priority + Getting started + first business action]
  end
  S3 -->|workspace created| S4
  S5 --> S6
  S4 -->|skip| S6
```

* Help ("Need help?") is available on every step; it is rule-based and labelled simulated.
* Errors state **what** happened, **why** it matters and **what to do next** (`mxErrHtml`). Entered values stay in the fields.
* Save progress / Save & exit store the step and organization in this browser; resuming returns to the same step (ONB-03). Repeated saves create nothing new (ONB-04).
* Back navigation keeps entered values (SCN-G).
* Switching language keeps typed form values (`mxCaptureForm` / `mxRestoreForm`, I18N-02).

## 2. Nine schemes

The scheme is stored on the tenancy organization, the facility and the workspace organization (ONB-05). Labels: SC01 Food & Beverage Products, SC02 Food Premises, SC03 Cosmetic Products, SC04 Pharmaceutical Products, SC05 Consumer Goods Products, SC06 Logistics Services, SC07 Slaughterhouses, SC08 Contract Manufacturing / OEM, SC09 Medical Device Products. Each choice shows a one-line applicability summary. **The summaries and any required-document checklist are proposals: VALIDATION REQUIRED** against the current official manual by a qualified person. No official requirement is claimed.

## 3. Intake (MER-014)

| Input | Method enumeration | Result |
|---|---|---|
| Six fictional company documents (one by one or all) | `synthetic fixture` | Listed in section B, classified, never approved |
| TXT / JSON | `browser text read` | First 600 characters kept as an excerpt |
| CSV (document upload or Data onboarding) | `csv parse` | Rows staged for review |
| XLSX | `xlsx parse` | Read in the browser with the PR #1 parser (`public/vendor/mx-xlsx.js`): deflate via `DecompressionStream`, Excel serial dates converted, **formulas never evaluated**, macros (`vbaProject.bin`) refused, external links ignored, 5 MB / 5 000 rows / 60 columns / 20 sheets limits, zip-bomb ratio check |
| PDF / PNG / JPG | `none` | Exact message: **"Document received as a demo candidate. Automated extraction unavailable. Manual review required."** (Mode C). No OCR, no external script |
| Anything else / wrong magic bytes / empty / > 5 MB | — | Refused with a reason; nothing staged (SEC-02) |

Duplicates: an identical file (SHA-256 of the bytes) is refused with "Duplicate of …". An identical staged row (same type, name, certificate, supplier product) gets the issue "Duplicate of staged row …" and cannot be verified. An unknown classification never becomes a certificate (the existing v095 guard asks for the type first; a forced row is `Unclassified` and blocked).

## 4. Review sections A–E (MER-015)

A Company & facility (with scheme note) · B Documents received (method, classification, status; "Create review candidate") · C Ingredients & products · D Certificates · E Issues, deferred and rejected.
Row actions: edit fields, **reclassify** (type), **match** to a supplier product, **confirm** (Verify fields), **reject**, **defer**, publish as an unverified record (HE only). Editing after verification resets the review (stale approval, DOC-06). Publishing twice is refused (DOM-01). Nothing is published automatically (DOC-08).

## 5. Publish and rollback

Unchanged from r11: `v07Publish` (HE only, signature must match the verified values, one record per row) and `v07Rollback`. See PUBLISH_REVERSAL_CHANGE_EVENTS.md.
