# 04 — Simulated integration mapping

All external data are **fictional fixtures** in `AS_HIST` / `AS_EXT` inside public/index.html. No network request is made (test SEC-005 records every request during the Assistant suite: 0 external). Real interfaces, fields and access rules are **VALIDATION REQUIRED**.

| System (simulated) | Fixture fields | MERANTI owner compared | Comparison key |
|---|---|---|---|
| MYeHALAL — historical | ref, orgName, facility, facilityAddress, type, scheme, status, submitted, decided, products[sku,name], ingredients[name,source,manufacturer], certificates[ref,expiry,version], bom[sku,version,ingredients], supplierOf | org, facility register, BOM, ingredients, products, documents | org id; facility id; SKU; ingredient name+supplier product; certificate ref |
| MYeHALAL — current | ref, meranti app id, facility, scheme, status, version | applications | MERANTI application id |
| MyHALALINGREDIENTS | name, source (supplier product), manufacturer, cert, certVersion | ingredients + supplier product certificate/version | ingredient name + supplier product |
| e-Cert | ref, product, expiry, version, state | supplier product certificate; simulated `ecerts` | supplier product id |

Labels on screen: "SIMULATED · NON-LIVE", "SIMULATED form · mapping not validated", "VALIDATION REQUIRED". Fictional references use DEMO- / HC-DEMO- prefixes.
