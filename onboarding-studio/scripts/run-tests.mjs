// Runs the automated tests and writes onboarding-studio/TEST_REPORT.md with real results.
// Usage: node onboarding-studio/scripts/run-tests.mjs [--e2e]
import { run } from 'node:test';
import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(here, '..');
const files = fs.readdirSync(path.join(dir, 'tests')).filter((f) => f.endsWith('.test.js')).map((f) => path.join(dir, 'tests', f));

const META = {
  T01: ['Seed fixture; Org Admin persona', 'org_a draft org + fac_a1', 'Draft in org_a; org_b untouched'],
  T02: ['Wizard step + draft saved', 'session draft {sources}', 'Step and inputs restored after serialize/deserialize'],
  T03: ['u_admin not a member of org_b', 'org_b', 'Read and update denied (NOT_A_MEMBER), audited'],
  T04: ['Staged CSV, nothing QA-verified', '1-row CSV', 'HE approve → NOT_QA_VERIFIED; publish → NOTHING_TO_PUBLISH'],
  T05: ['Procurement imports', 'CSV with "", commas, CRLF in quotes', 'Values identical in staging; no auto-verify'],
  T06: ['Procurement imports', 'Column-count error, unterminated quote, non-UTF-8', 'Job Failed with line + reason; master unchanged'],
  T07: ['Procurement imports', 'Deflate XLSX: 2 sheets, blank, formula, external link; macro file; fake .xlsx', 'Only first sheet, formula not evaluated, warnings; macro/fake refused'],
  T08: ['PDF sample', 'pdf_cert_coconut', 'Method label "SIMULATED, no OCR/AI"; page/line provenance'],
  T09: ['Manual entry', 'supplier form', 'sourceType manual, no file ref, enteredBy recorded, idempotent'],
  T10: ['Same row twice', '2 identical rows', 'DUPLICATE_IN_JOB blocking; merge only by QA with reason'],
  T11: ['Sample already published', 'Re-import DEMO-JAK-3301 row', 'DUPLICATE_MASTER; no second certificate/supplier'],
  T12: ['Bad dates', 'Feb 30, expired, from>until', 'DATE_INVALID / CERT_EXPIRED / DATE_RANGE_INVALID; expired kept as expired_retained only'],
  T13: ['Same cert number, two suppliers', '2 rows DEMO-X-1', 'SUPPLIER_PRODUCT_MISMATCH blocks verify + publish'],
  T14: ['HE-approved cert', 'edit validUntil', 'Status back to review; QA/HE decisions invalidated'],
  T15: ['PDF sample without Scope line', 'pdf_cert_shortening_renewal', 'PROVENANCE_MISSING blocking until location confirmed'],
  T16: ['Manual BOM line', 'Ghost Ingredient → SKU-CRY-100', 'BOM_INGREDIENT_MISSING; never published'],
  T17: ['Happy path', 'Sample CSV', 'Each certificate once, only in org_a'],
  T18: ['Published job', 'Same idempotency key + new key', 'Idempotent replay; no new entities/tasks/events'],
  T19: ['2 groups, failure injected in group 2', 'Alpha + Beta rows', 'Beta rolled back fully, Alpha kept; retry publishes Beta'],
  T20: ['org_b has same supplier name', '"Demo Spice Trading Sdn Bhd"', 'No cross-tenant match; separate entities'],
  T21: ['First task open', 'all certificate ids', 'Partial check refused; QA refused; HE completes → First Value + Core Activated'],
  T22: ['Task created only', 'Happy path', 'activated=false'],
  T23: ['Published DEMO-IF-2201', 'Renewal PDF sample', 'REVISION_CANDIDATE → v2, history kept, impact=impacted, approval re-evaluation + task'],
  T24: ['Cert with no BOM links', 'Solo Salt CSV', 'Impact unknown; not_impacted only after QA confirms coverage'],
  T25: ['Ingredient with BOM dependent', 'Shortening', 'REVERSAL_BLOCKED with dependents + next steps; BOM reversal kept with history'],
  T26: ['Reversed DEMO-JAK-3301', 'Same CSV again', 'DUPLICATE_JOB unless re-import+reason; restored as v3; audit chain valid'],
  T27: ['Org A personas', 'org_b ids job_b_0001, rec_b_1', 'Job/source/records/review/export/publish/retry/search all refused'],
  T28: ['Injection payloads', '=HYPERLINK, =1+2, <img onerror>', 'Export cells neutralised; HTML escaped'],
  T29: ['HE-approved records', 'Direct service calls', 'Procurement/QA/Admin/Operator/other org refused; SoD enforced'],
  T30: ['Two fresh runs', 'Seed fixture', 'Identical domain result; simulated connector failure retried'],
};

const results = [];
let current = null;
const stream = run({ files, concurrency: 1 });
stream.on('test:pass', (e) => { if (e.nesting === 0) results.push({ name: e.name, ok: true, ms: e.details.duration_ms }); });
stream.on('test:fail', (e) => { if (e.nesting === 0) results.push({ name: e.name, ok: false, ms: e.details.duration_ms, error: String(e.details.error?.cause?.message || e.details.error?.message || e.details.error).split('\n')[0] }); });
stream.on('data', () => {});
await new Promise((r) => stream.on('end', r));

let e2e = null;
if (process.argv.includes('--e2e')) {
  const out = path.join(os.tmpdir(), 'onboarding-e2e.json');
  spawnSync(process.execPath, [path.join(here, 'e2e.mjs')], { env: { ...process.env, E2E_JSON: out }, stdio: 'inherit' });
  if (fs.existsSync(out)) e2e = JSON.parse(fs.readFileSync(out, 'utf8'));
}

const sh = (c) => { try { return execSync(c, { cwd: dir }).toString().trim(); } catch { return 'n/a'; } };
const commit = sh('git rev-parse --short HEAD');
const dirty = sh('git status --porcelain -- ../public/onboarding . ') ? ' (+ uncommitted changes in working tree)' : '';
const now = new Date().toISOString();
const pass = results.filter((r) => r.ok).length;
const esc = (s) => String(s).replace(/\|/g, '\\|');
const rows = results.map((r) => {
  const id = r.name.split(' ')[0];
  const m = META[id] || ['—', '—', r.name.slice(id.length + 1)];
  return `| ${id} | ${esc(m[0])} | ${esc(m[1])} | ${esc(m[2])} | ${r.ok ? 'All assertions held' : esc(r.error)} | ${r.ok ? '✅ Pass' : '❌ Fail'} | ${r.ok ? '—' : `KI-${id}`} | ${Math.round(r.ms)} ms |`;
});
const md = `# TEST_REPORT — MERANTI Onboarding Studio v0.1

> Generated by \`node onboarding-studio/scripts/run-tests.mjs${e2e ? ' --e2e' : ''}\`. Do not edit by hand.
> DEMO / SYNTHETIC DATA. These tests check prototype logic; passing them is **not** evidence of production security.

| Item | Value |
|---|---|
| Run at (UTC) | ${now} |
| Commit | \`${commit}\`${dirty} |
| Runtime | Node ${process.version} on ${os.platform()} ${os.arch()} |
| Test runner | node:test (built-in), files: ${files.map((f) => path.basename(f)).join(', ')} |
| Fixture | fixture-2026-12-07 (synthetic), clock fixed at 2026-12-07T09:00Z inside tests |
| Result | **${pass} / ${results.length} passed**${results.length - pass ? `, ${results.length - pass} failed` : ''} |
${e2e ? `| Browser E2E | Chromium (Playwright) via scripts/e2e.mjs: **${e2e.pass} / ${e2e.steps.length} steps passed** at ${e2e.at} |\n` : ''}
## Automated domain tests (T01–T30 + security)

Every row is an executed automated test, not a manual check. Precondition / fixture / expected are summarised from the test source in \`onboarding-studio/tests/\`.

| ID | Precondition | Input fixture | Expected | Actual | Result | Issue | Time |
|---|---|---|---|---|---|---|---|
${rows.join('\n')}
${e2e ? `\n## Browser end-to-end journey (real UI)\n\n| # | Step | Result |\n|---|---|---|\n${e2e.steps.map((s, i) => `| ${i + 1} | ${esc(s.name)} | ${s.ok ? '✅ Pass' : `❌ ${esc(s.error)}`} |`).join('\n')}\n` : ''}
## How to reproduce

\`\`\`bash
node --test onboarding-studio/tests/*.test.js          # domain tests only (no install needed, Node 20+)
node onboarding-studio/scripts/run-tests.mjs --e2e   # tests + browser journey, rewrites this report (needs Playwright + Chromium)
\`\`\`

## Known issues / limits

See "Known Issues" in [README.md](README.md#known-issues). No Critical test is failing in this run${pass === results.length ? '' : ' — EXCEPT the failures listed above'}.
`;
fs.writeFileSync(path.join(dir, 'TEST_REPORT.md'), md);
console.log(`${pass}/${results.length} passed${e2e ? `; e2e ${e2e.pass}/${e2e.steps.length}` : ''} → TEST_REPORT.md`);
process.exit(pass === results.length && (!e2e || !e2e.fail) ? 0 : 1);
