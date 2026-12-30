# 20 — End-to-end scenarios and the five demos (with reset instructions)

All data is synthetic. Use the fictional persona **Aina (Halal Executive, Nusantara Foods)** unless a step says otherwise. Sample files are in the app at `/samples/hdi/` and in the repository at `public/samples/hdi/` (A, B, C, E, invalid; D = upload A again).

## Reset (applies to every demo)
1. **Demo controls** (header) → **Reset demo to original state**, or in the browser console: `localStorage.clear(); location.reload()`.
2. Sign in as Aina → *Explore a prepared example*.
3. Mock portal draft only: open `/mock-portal/` → **Reset**, or run `localStorage.removeItem('mock-mye-draft')`.
4. Extension (Demo 4b only): remove and re-load the unpacked extension in `chrome://extensions`.

Every demo was executed by the automated suites listed below; the same steps are performed with the visible buttons.

## Demo 1 — First-time customer onboarding (historical import)
1. AI Assistant → MERANTI Assistant → Retrieve card → **Import Historical Application from Documents**.
2. Read the synthetic-data warning. Choose the six files of scenario A.
3. Click **Read the files**. Each document shows its status and method (XLSX parser, text PDF).
4. Preview: every value shows file · page/line or sheet/row/column. Optionally correct a value or mark it Unknown.
5. **Match**: you see exact, possible, new, conflict (Cane Sugar supplier) and expired (two certificates) items.
6. Human review: decide each flagged item, then **Confirm review**.
7. **Import** (Halal Executive). The completion screen shows the historical record `Historical record (imported)` and five follow-up actions (Open Application, Start Renewal, Start New Application, View Import History, Return to Assistant).

Tests: HDI-001…018, HDI-X01…X06, INT-01. Variants: scenario C (incomplete), D (duplicate refused), E (other company stopped).

## Demo 2 — Renewal from the imported record
1. Completion screen → **Start Renewal**, or Assistant → Renew → choose the imported record as the baseline.
2. **Compare with current data**: the differences (suppliers, certificates, BOM, SKUs) are listed. Changes that need action become tasks or impact assessments.
3. Create the renewal draft. The imported record stays unchanged as the parent.
4. Step 4: **Prepare Browser Connector Transfer**. The mapping preview opens; approval stays blocked until the renewal is approved for filing.

Tests: HDI-017, INT-02, INT-03, INT-04, assistant suites.

## Demo 3 — New application with mock form preview
1. Assistant → Apply. Choose facility FAC-A1, scheme PR and a name → choose SKU-A01 and the evidence of SP-101 → **Create application draft**.
2. Complete the form mapping corrections. Go to internal review and approval (QA Farah, then HE Aina) → “Approved for filing”.
3. Back in the Apply workflow: **Preview Mock Portal Form**.

Tests: INT-05, assistant APP-*, restore-core.

## Demo 4 — Browser-assisted entry
**4a (in-app simulator):**
1. Open the connector from Demo 3, or use Assistant home → Tools → **Open Browser Connector Demo** → select the approved application.
2. **Prepare mapping**. Review the differences (states, current vs proposed value, source).
3. Tick the fields and confirm (HE) → **Fill selected fields**. The form is re-read: verified / failed / skipped.
4. Mock form → page 6 Review → **Save draft (simulated)**. Then **Save result** (transfer record, not submitted).
5. Assistant → Sync → system “Mock MYeHALAL training form (saved draft)” → the comparison shows matched and different values (local simulated reconciliation).

**4b (Chrome extension):** see `extension/meranti-connector/README.md`.
1. In 4a, download the transfer package.
2. Open `/mock-portal/` in Chrome with the unpacked extension.
3. In the side panel: preview, tick, confirm, fill, verify.

Tests: BCP-001…022, EXT-01…08, INT-05, INT-06, BCP-022.

## Demo 5 — Failure and recovery
1. In the Browser Connector Demo, switch on the sample errors: *existing different values*, *read-only field*, *renamed field*, *interruption*.
2. Prepare → approve → fill. The run stops after 8 writes. Field errors are isolated, with reasons.
3. **Resume from checkpoint**: the remaining fields are filled, and already written values are not written twice.
4. Change a portal value by hand → **Verify again** → Mismatch → **Retry failed field**.
5. **Save result**, then open **Activity history**: the session, transfer record and audit events (CONNECTOR_*, HDI_*) are listed.

Tests: BCP-010, BCP-014…016, BCP-X01…X05, INT-07.

## Integration regression (INT-*)
| ID | Covers |
|---|---|
| INT-01 | Retrieve → Import (home entry, Retrieve “documents” source, scenario A imported) |
| INT-02 | Import → Renew |
| INT-03 | Renew → Impact / tasks |
| INT-04 | Renew → Connector (blocked until approval) |
| INT-05 | Apply → Connector (fill, verify, save draft) |
| BCP-022 / INT-06 | Connector → Sync (with and without draft) |
| INT-07 / 07b | Activity history |
| INT-08 | Permissions |
| INT-09 | Data Management / single canonical store |
| INT-10 | Other modules render |
| INT-11 | EN/JA/BM |
| INT-12 | No page errors |
| INT-13 | All nine schemes |
