# 00 Baseline audit, Ver 2.7

| Item | Value |
|---|---|
| Base | Frozen Ver 2.6 code `1c07b8a`, 901 of 901 checks |
| Production | Ver 2.5, `01ed5ed`, not touched |
| Instruction | PM Master Ver 2.6 and Ver 2.7 of 28 December 2026 |

What Ver 2.6 had for the 61 capabilities: common applications, evidence, BOM, training, CAPA, an official source register and a contract field. It had no record type for any scheme, no lots, no formula or component, no outlet or kitchen structure, no fleet or livestock, and no sharing between a factory and a brand. Food premises could not use the Assistant.

## Older faults found while testing Ver 2.7

| Fault, also in Production | How to see it | Fix in Ver 2.7 | Test |
|---|---|---|---|
| New food premises and service applications could not finish the simulated handoff | Approve a new SC02 or SC06 application, run the handoff: "Complete mapped fields first: Products / menu" | The menu, or "Service without products", fills the field | PREMASSIST, LOGISTICS |
| An application could not be submitted again after linked evidence changed | Approve, change the version of linked evidence, return to preparation: the submit button stays closed | The old approval no longer blocks the new review. Filing on an old approval stays refused | COSMETICS, PHARMA, DEVICES |
