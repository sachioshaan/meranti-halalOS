// FIX-25: inventory of global functions that are redefined by later layers. Read-only static scan in page load order.
// Usage: node tools/override-inventory.mjs [repo root] [--json]
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const root = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.', html = readFileSync(join(root, 'public/index.html'), 'utf8'), units = [];
for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
  const src = (m[1].match(/src="([^"]+)"/) || [])[1], id = (m[1].match(/id="([^"]+)"/) || [])[1], line = html.slice(0, m.index).split('\n').length;
  if (src) { const f = join(root, 'public', src.replace(/^\//, '').split('?')[0]); if (existsSync(f)) units.push([src, readFileSync(f, 'utf8')]); } else units.push(['index.html ' + (id || 'script at line ' + line), m[2]]);
}
const defs = new Map(), add = (n, u, kind) => { if (!defs.has(n)) defs.set(n, []); defs.get(n).push({ unit: u, kind }); };
for (const [u, code] of units) for (const line of code.split('\n')) for (const m of line.matchAll(/(?:^|[;}\s])function\s+([A-Za-z_$][\w$]*)\s*\(|(?:^|[;}\s])(?:window\.)?([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?(?:function\b|\([^()]*\)\s*=>)/g)) if (m[1] || !/(?:const|let|var)\s+$/.test(line.slice(0, m.index + m[0].indexOf(m[2])))) add(m[1] || m[2], u, m[1] ? 'declaration' : 'assignment');
const over = [...defs].filter(([, d]) => d.length > 1 && d.some((x) => x.kind === 'assignment')).map(([name, d]) => ({ name, definitions: d.length, chain: d.map((x) => x.unit), effective: d.at(-1).unit })).sort((a, b) => b.definitions - a.definitions || a.name.localeCompare(b.name));
const out = { units: units.map((u) => u[0]), overriddenNames: over.length, reassignments: over.reduce((n, o) => n + o.definitions - 1, 0), over };
if (process.argv.includes('--json')) console.log(JSON.stringify(out, null, 1));
else { console.log(`${out.overriddenNames} overridden names, ${out.reassignments} re-definitions, ${units.length} script units`); for (const o of over) console.log(`${o.definitions}  ${o.name}  effective: ${o.effective}`); }
