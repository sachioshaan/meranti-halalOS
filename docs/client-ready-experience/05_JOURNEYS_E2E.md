# 05 Journeys J1–J6 (PM-204 / PM-206)

All runs: `tests/experience.e2e.mjs`, Chromium, local static server with the Vercel headers (CSP), fresh synthetic
session. "Automated" here means a scripted browser run that mixes real clicks (chooser, readiness links, declaration
fields, save buttons) with calls to the existing domain functions for long review chains. No human performed these runs.

## J1 Renewal: one contiguous run (PASS)

| Step | What happened (fixture IDs from the run) | Guard verified |
|---|---|---|
| 1 | HE dashboard rendered → Assistant | — |
| 2 | Chooser → "existing record" → simulated MYeHALAL record `DEMO-MYE-HIST-2023-0412`; 7 items needed a decision; QA/HE decisions, review confirmed, rows verified by QA and published by HE; historical record **APP-2501** (`Historical record (imported)`, external status unverified) | human gate, QA cannot publish |
| 3–4 | Renew from APP-2501 → comparison found company, facility, SKU removed/added, BOM, supplier, certificate changes and an expired document; renewal draft **APP-2502** linked to APP-2501; second generate call created nothing; APP-2501 unchanged | no duplicate, old snapshot kept |
| 5 | Linked impact assessments IMPACT-41/43: HE close refused while QA pending; QA verified; HE closed | QA before HE |
| 6 | Readiness via checklist links: processing aids, packaging, two declarations (browser clicks); certificate review by QA/HE; submit → QA approve → HE approve → `Approved for filing` (HE approving during the QA step left it in review) | company approval template (QA → HE) |
| 6b | Packaging changed after approval → stage back to `Preparing`, re-review required, simulated handoff refused; re-submitted and re-approved | stale approval |
| 7 | Simulated handoff once (second call ignored): filing mode `simulated`, ref `DEMO-MYEHALAL-0001`, external status "Simulated handoff only (no authority receipt)" | never an official status |
| 8 | Reload: APP-2502 history CREATED → IMPACT_LINKED → SAVED… → RE_REVIEW_REQUIRED → … → SIMULATED_HANDOFF; one renewal for APP-2501; APP-2501 still historical | no duplicates |

Not inside this run (gaps, not claimed): step 5 of the master (missing supplier evidence requested through Connect,
supplier grant/delivery, buyer verification) and the Browser Connector mock fill/re-read in step 7. Those flows have
separate existing tests (v010, m309, m1211 BCP/extension) but were not chained into J1. Negative cases covered in the run:
QA cannot publish, HE cannot skip QA, change after approval, transfer before re-approval, duplicate generate/handoff.
Not covered: missing certificate issuer/scope, wrong-organization renewal, partial transfer retry.

## J2 First-time applicant, OS only (PARTIAL)

A new application is created in Applications (scheme PR, facility FAC-A1) without any Connect request; it starts as a
draft with readiness 4/12 and submission is refused while items are open. Not run here: new onboarding company,
supplier/material import, publish, readiness completion to handoff for a brand-new company.

## J3 Ongoing operations OS + Connect (NOT RUN as one journey)

Existing suites cover the parts (certificate attention items, request → response → grant → delivery → impact, CAPA board).
No contiguous J3 run in this sprint.

## J4 Connect only (NOT RUN)

Not run. Whether an independent Connect-only participant can operate without new policy has not been re-assessed.

## J5 Amendment (PARTIAL)

An amendment created from the approved renewal APP-2502 is a new linked record (Draft); APP-2502 is unchanged. Edit,
compare, review and rejected/changes-requested paths for the amendment were not run.

## J6 Variants (PARTIAL)

Nine schemes selectable with differentiated fields (J6a); fifteen identities sign into their own organizations and
cannot write another organization's checklist by forging the active organization (J6b). OEM formula change / factory
switch and Food Premises receiving/hygiene workflows do not exist and were not built (decision needed).
