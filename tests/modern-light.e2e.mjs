// MERANTI Modern Light — presentation-layer checks (theme tokens, shell, accessibility, responsive, no business-state change).
// Usage:  node tests/serve.mjs 8096 &   then   BASE=http://localhost:8096/ node tests/modern-light.e2e.mjs
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const BASE = process.env.BASE || 'http://localhost:8096/';
const axeSrc = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const results = [];
const check = (id, ok, detail = '') => { results.push({ id, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${detail ? ' — ' + detail : ''}`); };
const browser = await chromium.launch();
const errors = [];
const open = async (w = 1280) => { const p = await browser.newPage({ viewport: { width: w, height: 900 } }); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(BASE); return p; };
const SCREENS = [['aina', 'BUY-A', 'home'], ['aina', 'BUY-A', 'certificates'], ['aina', 'BUY-A', 'apps'], ['farah', 'BUY-A', 'reviewinbox'], ['aina', 'BUY-A', 'importhistory'], ['aina', 'BUY-A', 'request'], ['aina', 'BUY-A', 'auditboard'], ['aina', 'BUY-A', 'setup'], ['aina', 'BUY-A', 'agentprojects'], ['hazim', 'SUP-A', 'grant'], ['adil', 'DIST-A', 'delivery'], ['siti', 'PREM-A', 'home']];

let page = await open();
await page.evaluate(() => { login('aina'); r071ExploreSample(); v06Navigate('home'); });
const tok = await page.evaluate(() => { const cs = getComputedStyle(document.documentElement); const g = (k) => cs.getPropertyValue(k).trim(); return { theme: document.documentElement.dataset.theme, bg: g('--color-background'), surface: g('--color-surface'), action: g('--color-action-primary'), navActive: g('--color-nav-active-bg'), legacyPine: g('--pine'), brandPine: g('--brand-pine'), legacyMuted: g('--muted'), textSecondary: g('--color-text-secondary') }; });
check('ML-01 Modern Light is the default theme (data-theme on <html>)', tok.theme === 'modern-light', JSON.stringify(tok));
// v2 (spec change): background/sidebar now come from the Notion brand palette (Ivory-based), see docs/design/modern-light-v2.
check('ML-02 foundation and semantic tokens resolve', ['#fafaf7', '#ffffff'].includes(tok.bg.toLowerCase()) && tok.surface && tok.action && tok.navActive);
check('ML-03 legacy variable names alias the semantic tokens (earlier layers keep working)', tok.legacyPine === tok.brandPine && tok.legacyMuted === tok.textSecondary);
const shell = await page.evaluate(() => ({ svg: document.querySelectorAll('.side .nav svg.ml-ic').length, groups: document.querySelectorAll('.side .nav').length, symbolIcons: [...document.querySelectorAll('.side .nav i')].length, current: !!document.querySelector('.subnav [aria-current="page"]'), sideBg: getComputedStyle(document.querySelector('.side')).backgroundColor, picker: !!document.querySelector('[data-theme-picker],#theme-picker') }));
check('ML-04 light sidebar with one outline SVG icon per group and no text-symbol icons', shell.svg === shell.groups && shell.symbolIcons === 0 && shell.sideBg === 'rgb(246, 244, 236)', JSON.stringify(shell));
check('ML-05 active page is marked (aria-current) and no theme picker is shipped', shell.current && !shell.picker);
const before = await page.evaluate(() => localStorage.getItem('ai-halal-v06-data'));
const col = await page.evaluate(() => { mlToggleSidebar(); const r = { on: document.documentElement.classList.contains('ml-collapsed'), pref: localStorage.getItem('meranti-ui-sidebar'), labels: [...document.querySelectorAll('.side .nav')].every((b) => b.getAttribute('aria-label')) }; mlToggleSidebar(); r.off = !document.documentElement.classList.contains('ml-collapsed'); r.pref2 = localStorage.getItem('meranti-ui-sidebar'); return r; });
const after = await page.evaluate(() => localStorage.getItem('ai-halal-v06-data'));
check('ML-06 sidebar collapse is a UI preference only: own storage key, labelled icon buttons, business state unchanged', col.on && col.off && col.pref === 'collapsed' && col.pref2 === 'expanded' && col.labels && before === after, JSON.stringify({ ...col, stateUnchanged: before === after }));
const greet = await page.evaluate(() => ({ g: document.querySelector('.ml-greet')?.textContent, h1: document.querySelector('h1').textContent }));
check('ML-07 dashboard greets the signed-in demo identity; title unchanged', /Welcome back, Aina/.test(greet.g || '') && greet.h1 === 'My dashboard', JSON.stringify(greet));
const small = await page.evaluate(() => { const bad = []; login('aina'); for (const g of visibleNav()) for (const v of g.views) { v06Navigate(v[0].slice(4)); document.querySelectorAll('#app *').forEach((e) => { if (!e.offsetParent) return; if (e.closest('.heading .eyebrow')) return; const t = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (t && parseFloat(getComputedStyle(e).fontSize) < 12) bad.push(e.className || e.tagName); }); } return [...new Set(bad)]; });
check('ML-08 no visible text below 12 px on any manufacturer screen', small.length === 0, small.join(', '));
await page.close();

// Accessibility (axe-core, WCAG 2.0/2.1/2.2 A + AA) on 12 representative screens in three languages
const axeBad = {};
for (const lang of ['en', 'ja', 'ms']) {
  page = await open();
  await page.evaluate((l) => { login('aina'); r071ExploreSample(); v02Role('farah', 'BUY-A'); v07Sample(); setLanguage(l); }, lang);
  for (const s of SCREENS) {
    await page.evaluate(([u, o, t]) => { v02Role(u, o); v06Navigate(t); }, s);
    await page.addScriptTag({ content: axeSrc });
    const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => x.id));
    if (v.length) axeBad[lang + ':' + s.join(':')] = v;
  }
  await page.close();
}
check('ML-09 axe WCAG 2.2 A/AA: 0 violations on 12 screens × EN/JA/BM', Object.keys(axeBad).length === 0, JSON.stringify(axeBad));

// Responsive: no horizontal overflow on 12 screens at six widths; drawer navigation on phones
const over = {};
for (const w of [360, 390, 768, 1024, 1280, 1440]) {
  page = await open(w);
  await page.evaluate(() => { login('aina'); r071ExploreSample(); v02Role('farah', 'BUY-A'); v07Sample(); });
  for (const s of SCREENS) { const o = await page.evaluate(([u, o2, t]) => { v02Role(u, o2); v06Navigate(t); return document.documentElement.scrollWidth - window.innerWidth; }, s); if (o > 0) over[w + ':' + s[2]] = o; }
  if (w === 390) {
    const d = await page.evaluate(() => { const hidden = getComputedStyle(document.querySelector('.sideitems')).display === 'none'; document.querySelector('.mx-menu-toggle').click(); const panel = getComputedStyle(document.querySelector('.sideitems')); return { hidden, overlay: panel.position === 'absolute' && panel.display !== 'none', target: document.querySelector('.side .subnav button').getBoundingClientRect().height }; });
    check('ML-10 phone navigation is a drawer with ≥ 44 px touch targets', d.hidden && d.overlay && d.target >= 44, JSON.stringify(d));
  }
  await page.close();
}
check('ML-11 no horizontal overflow at 360/390/768/1024/1280/1440 px', Object.keys(over).length === 0, JSON.stringify(over));
check('ML-00 no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
const pass = results.filter((r) => r.ok).length;
console.log(`RESULT ${pass} / ${results.length}`);
process.exit(pass === results.length ? 0 : 1);
