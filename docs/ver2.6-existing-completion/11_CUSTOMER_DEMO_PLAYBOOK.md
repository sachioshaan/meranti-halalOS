# 11 Customer demo playbook, Ver 2.6

Scripts A, B and C in `docs/client-ready-v23/10_CLIENT_DEMO_PLAYBOOK.md` stay valid. In script A, the expiry of the previous certificate must now be entered before the review.

Say first: "All companies, people and certificates are fictional. Government systems are simulations. The assistant follows rules; it is not live AI. Nothing is sent to an authority."

| Show | Identity | Steps | Expect |
|---|---|---|---|
| Expired certificate | Aina, Nusantara Foods | Applications, APP-2408, enter `2026-06-30`, Record expiry | "Expired"; review stays closed until a person decides |
| Renewal period | Aina | On a fresh start, enter `2027-05-31` | Period 2026-11-30 to 2027-02-28 |
| Official documents | Aina | Regulatory references | Five documents, one "Not yet in force" |
| Facility access | Rahim, then Siti, food premises company | Facilities: untick one outlet for Siti; switch to Siti | Siti sees one outlet |
| BOM correction | Aina | Ingredients & products, Correct a product BOM | Reason required; affected application returns to preparation |
| CAPA | Farah, Aina | Verify, change the text, try to close | Verification is gone; closing refused |

Do not say: official integration, regulatory approval, certified, live AI, production security, legally complete.

## Acceptance test with people (not run)

| Task | Measure |
|---|---|
| Record an expiry and name the renewal period | Done without help, minutes |
| Explain why a review is closed | Correct reason named |
| Correct a BOM and find the affected application | Done without help, errors |
| Limit a PIC to one outlet | Done without help |

Record the number of people, help requests and where they stopped. Participants need the CEO's approval. Until then: VALIDATION REQUIRED.
