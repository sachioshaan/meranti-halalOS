# 06 Functional journeys

All journeys click and type in the visible page. Data is fictional.

| Gate A journey | Test | Refusals tested | Result |
|---|---|---|---|
| 1 Renewal of a certified company | J1 | Double start, changed content after approval, old package | Passed |
| 2 First application of a new company, without Connect | J2 | Duplicate ingredient, other company | Passed |
| 3 Supplier certificate renewal | J3 | Return without reason, returned delivery | Passed |
| 4 Supplier change, two buyers | J4 | QA closing a CAPA, closing without a decision | Passed |
| 5 Amendment and routing | J5, AMEND | Draft or foreign base, submitter before QA | Passed |
| 6 Nine schemes | J6, NINE | Other roles | Passed; common functions only |
| 7 Connect only | J6 | Request of another buyer | Passed; no application created |
| 8 Failure and duplicates | AT-23, HDI-X01, HDI-013, ACT-01, APPROVE, ROLES | 67 direct calls | Passed |
| 9 Languages, sizes, keyboard | WORDS, SIZE, AT-17, AT-29, DIRTY | - | Passed |
| 10 Preview | see 10 | - | Not possible from here: the Preview asks for a Vercel sign-in |

## New renewal path, step by step

1. Aina opens a renewal. "Renewal check" says that the expiry is not recorded.
2. She enters the date printed on the certificate. The period and today's state appear.
3. If the certificate has expired, the review stays closed. QA or the Halal Executive records why it stays a renewal, or Aina changes it to a new application.
4. Differences from the filed application are listed with a suggested route.

EXP J1 (`tests/experience.e2e.mjs`) gained step 2, because the rule is new. No check was removed.
