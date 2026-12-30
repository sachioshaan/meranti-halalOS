// Regenerates docs/v0.10.0/TRACEABILITY.md from the latest machine-readable results.
import { readFileSync, writeFileSync } from 'node:fs';
const R = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const v = R('./results/v010-latest.json'), g = R('./results/latest.json');
const vm = { ONB: 'MER-011', ACT: 'MER-003', DOC: 'MER-014/015', SEC: 'MER-014', CERT: 'MER-005', AUTH: 'MER-004', CN: 'MER-008', INV: 'MER-013', DOM: 'MER-004', TASK: 'MER-006/007', CAPA: 'MER-016', AI: 'MER-017/018', UX: 'MER-020', REG: 'MER-010/019', I18N: 'MER-009', SCN: 'MER-010 (end-to-end)' };
const vo = { 'ONB-05': 'MER-012', 'ONB-05a': 'MER-012', 'ONB-05-ERR': 'MER-012', 'DOC-07': 'MER-015', 'DOC-12': 'MER-015', 'DOC-06': 'MER-015', 'DOC-08': 'MER-015', 'AI-05': 'MER-018', 'AI-02': 'MER-018', 'UX-02': 'MER-009/019', 'REG-01': 'MER-019', 'TASK-07': 'MER-007', 'TASK-05': 'MER-007', 'SCN-F': 'MER-009' };
const gm = { A: 'MER-011', B: 'MER-014', C: 'MER-008', D: 'MER-004', E: 'MER-003/008', F: 'MER-002/010', P1: 'MER-018', U: 'MER-004', OS: 'MER-019', UX: 'MER-020', VER: 'MER-010', SEC: 'MER-002', DATA: 'MER-018' };
const row = (x, mer) => `| ${x.id} | ${mer} | ${x.scenario.replace(/\|/g, '/')} | ${x.result} |`;
const head = '| Test ID | MER | Scenario | Result |\n|---|---|---|---|\n';
const out = readFileSync(new URL('./trace-header.md', import.meta.url), 'utf8') + `\nAcceptance run: commit ${v.commit} · ${v.date} · **${v.pass} / ${v.total} PASS**\n\n` + head + v.results.map((x) => row(x, vo[x.id] || vm[x.id.split('-')[0]] || '')).join('\n')
  + `\n\n## Regression suite (\`tests/demo.e2e.mjs\`)\n\nRegression run: commit ${g[0]?.commit} · ${g[0]?.date} · **${g.filter((x) => x.result === 'PASS').length} / ${g.length} PASS**\n\n` + head + g.map((x) => row(x, gm[x.id.replace(/[0-9].*$/, '').replace(/-$/, '')] || gm[x.id.split('-')[0]] || 'regression')).join('\n') + '\n';
writeFileSync(new URL('../docs/v0.10.0/TRACEABILITY.md', import.meta.url), out);
console.log('traceability written');
