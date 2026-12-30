# 01 Scope and decisions

Scope: complete and verify existing functions, A001 to A071. No new business module. Development is authorized by the CEO's instruction of 28 December 2026; merge and Production are not.

| No. | Decision | Status |
|---|---|---|
| D1 | Separate pull requests: Ver 2.6 to `main`, Ver 2.7 on top of Ver 2.6 | APPROVED |
| D2 | A Food Premises PIC sees assigned facilities only. Other roles see all facilities unless the company limits them | PROPOSED |
| D3 | Procurement can follow its own requests only when the company switches this on. Default: off | PROPOSED |
| D4 | A company can forbid approval by the person who submitted. Default: off, as before | PROPOSED |
| D5 | Renewal period 6 to 3 months before expiry; after expiry the normal route is a new application (MPPHM 22(1) to (3)) | VALIDATION REQUIRED |
| D6 | A person can keep an expired case as a renewal with a recorded reason. Blocking it completely would turn an unreviewed reading of the manual into a legal gate | VALIDATION REQUIRED |
| D7 | A changed product, menu, facility or applicant suggests a new application (22(4)(a), 37(4)). It is a suggestion and blocks nothing | VALIDATION REQUIRED |
| D8 | IHCS or HAS is suggested from the company size a person records. Unknown size gives no suggestion | VALIDATION REQUIRED |
| D9 | `/onboarding/` stays as an unlinked reference | UNDER REVIEW |
| D10 | Merge and Production release of Ver 2.6 | UNDER REVIEW (CEO) |

Deferred to Ver 2.7: the rule registry, self-monitoring tests, permits, complaints, contracts, labels, workforce records and all scheme-specific work. Out of scope: live sign-in, database, real files, live integrations, OCR and AI models.
