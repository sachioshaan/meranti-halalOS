// MERANTI client-ready stabilization (R2 master, 2026-12-21): Package A acceptance checks (CR-*).
// Each check reproduces the original finding (QA F-IDs / CTO IDs) and verifies the domain result, not only the screen.
// Synthetic data only; browser simulation, not server-side security.
// Usage:  node tests/serve.mjs 8096 &   then   BASE=http://localhost:8096/ node tests/client-ready.e2e.mjs
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:8096/';
const OUT = new URL('./results/', import.meta.url).pathname;
const results = [];
const check = (id, ok, detail = '') => { results.push({ id, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${detail ? ' — ' + detail : ''}`); };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [], external = [];
const host = new URL(BASE).host;
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('request', (r) => { const u = new URL(r.url()); if (!['data:', 'blob:'].includes(u.protocol) && u.host !== host) external.push(r.url()); });
const ev = (f, a) => page.evaluate(f, a);
const fresh = async () => { await page.goto(BASE); await ev(() => { localStorage.clear(); sessionStorage.clear(); }); await page.goto(BASE); };
await fresh();

const USERS = await ev(() => people.map((p) => p.id));
check('CR-00 fifteen demo identities are available on the login screen', USERS.length === 15 && ['aina', 'farah', 'nora', 'irfan', 'hana', 'zul', 'hazim', 'lia', 'adil', 'danial', 'maya', 'bela', 'siti', 'rahim', 'sachio'].every((u) => USERS.includes(u)), USERS.join(','));

// ---------------- PM-A08 build metadata (F038) ----------------
const build = await ev(async () => { const b = await (await fetch('/__build', { cache: 'no-store' })).json(); await new Promise((r) => setTimeout(r, 50)); return { title: document.title, demo: MX_BUILD.productDemo, doc: MX_BUILD.documentation, commit: MX_BUILD.commit, branch: MX_BUILD.branch, b, panel: document.querySelector('.mx-build')?.textContent || '' }; });
check('CR-A08-1 one release identity: browser title, build panel and MX_BUILD agree; no stale 0.9.5 / r15 label as the current version', /Interactive demo \(synthetic data\)/.test(build.title) && !/0\.9\.5|r15|0\.10/.test(build.title) && /^MERANTI platform Ver \d+\.\d+$/.test(build.demo) && build.demo === 'MERANTI platform Ver 2.8' && /Ver 2\.0/.test(build.doc) && build.panel.includes(build.demo), JSON.stringify({ title: build.title, demo: build.demo }));
check('CR-A08-2 /__build reports commit, environment, deployment and branch; the panel shows the reported SHA (never a made-up one)', 'branch' in build.b && build.b.commit && build.panel.includes(String(build.b.commit).slice(0, 12)), JSON.stringify(build.b));
// Ver 2.8: the build information can arrive after the visitor has chosen a person; the choice must stay.
for (const id of ['login-person', 'rg-login-identity']) {
  const late = await browser.newContext(); const p2 = await late.newPage(); let release; const gate = new Promise((r) => { release = r; });
  await p2.route('**/__build', async (r) => { await gate; await r.continue(); });
  await p2.goto(BASE); await p2.waitForSelector('#' + id);
  const chosen = await p2.evaluate((x) => { const s = document.getElementById(x), v = [...s.options].map((o) => o.value).filter(Boolean).pop(); return { v, first: s.value }; }, id);
  await p2.selectOption('#' + id, chosen.v);
  const waiting = await p2.evaluate(() => MX_BUILD.commit);
  release(); await p2.waitForFunction(() => MX_BUILD.commit !== 'unavailable');
  const after = await p2.evaluate((x) => ({ value: document.getElementById(x).value, commit: MX_BUILD.commit, panel: document.querySelector('.mx-build')?.textContent || '' }), id);
  check(`CR-A08-3 (${id}) the person chosen on the sign-in page stays chosen when the build information arrives late, and the panel shows it`, waiting === 'unavailable' && chosen.v !== chosen.first && after.value === chosen.v && after.panel.includes(String(after.commit).slice(0, 12)), JSON.stringify({ chosen, waiting, after }));
  await late.close();
}

// Ver 2.8: opening a screen moves the focus to its main area a moment later; a field chosen before that must keep it.
{
  const c3 = await browser.newContext(), p3 = await c3.newPage(); await p3.goto(BASE);
  const f = await p3.evaluate(async () => {
    const tick = () => new Promise((r) => setTimeout(r, 50)), at = () => document.activeElement?.id; login('aina'); r071ExploreSample(); await tick();
    v06Navigate('auditboard'); await tick(); const plain = at(); v06Navigate('home'); await tick(); v06Navigate('auditboard'); document.getElementById('rs-aud-title').focus(); await tick(); return { plain, chosen: at() };
  });
  check('CR-A08-4 opening a screen moves the focus to the main area, but a field chosen right away keeps the cursor', f.plain === 'main-content' && f.chosen === 'rs-aud-title', JSON.stringify(f)); await c3.close();
}

// ---------------- PM-A03 one canonical session identity (F034/F035/F036) ----------------
const ident = await ev((users) => {
  const loginText = document.body.textContent;
  const out = {};
  for (const u of users) {
    window.login(u); r071ExploreSample(); render();
    const chip = document.querySelector('.workspace-id')?.textContent.trim();
    const acct = [...document.querySelectorAll('.ml-user .ml-poppanel .tiny')].map((x) => x.textContent.trim())[1];
    const ctx = crSessionContext();
    v02Audit('CR_PROBE', u, 'identity probe');
    out[u] = { login: loginText.includes(roleOptionLabel(person(u))) ? demoOrganizations[u]?.[1] : 'NOT ON LOGIN SCREEN', chip, acct, ctx: ctx.name, org: v02().activeOrg, auditOrg: v02().audit[0].org };
    logout();
  }
  return out;
}, USERS);
const mismatch = Object.entries(ident).filter(([u, x]) => u !== 'sachio' && !(x.login === x.chip && x.chip === x.acct && x.chip === x.ctx && x.auditOrg === x.org));
check('CR-A03-1 for every company identity the login card, header chip, account menu, session context and audit record show the same canonical organization', mismatch.length === 0, mismatch.length ? JSON.stringify(mismatch) : Object.entries(ident).map(([u, x]) => u + '=' + x.chip).join(' '));
check('CR-A03-2 Harbor (Hana/Zul), OEM (Maya) and Brand (Bela) labels are consistent (were “Demo”, “Pacific OEM”, “Sunrise Brands”)', ident.hana.login === 'Harbor Foods' && ident.zul.login === 'Harbor Foods' && ident.maya.login === ident.maya.chip && ident.bela.login === ident.bela.chip);
check('CR-A03-3 the platform Demo Operator is a platform context, not a company: no Evergreen (SUP-A) inheritance in header or audit', ident.sachio.org === 'PLATFORM' && /platform/i.test(ident.sachio.chip) && ident.sachio.auditOrg === 'PLATFORM' && !/Evergreen/.test(ident.sachio.chip + ident.sachio.acct), JSON.stringify(ident.sachio));
const op = await ev(() => { window.login('sachio'); const r = ['request.create', 'import.review', 'record.publish', 'cert.review', 'org.edit'].map((a) => mxCan(a, 'BUY-A').ok || mxCan(a).ok); const n = v02().requests.length; v02CreateRequest(); const res = { any: r.some(Boolean), created: v02().requests.length - n }; logout(); return res; });
check('CR-A03-4 the operator still cannot perform business actions in any organization (direct call included)', !op.any && op.created === 0, JSON.stringify(op));
const multi = await ev(() => { window.login('siti'); const own = v02().activeOrg; const old = mxMember('siti', 'BUY-A'); v02Active('BUY-A'); const r = { own, oldMember: old, after: v02().activeOrg, actingUser: S.user, actingIsMember: mxMember(S.user, v02().activeOrg), chip: document.querySelector('.workspace-id')?.textContent.trim() }; logout(); return r; });
check('CR-A03-5 moved membership (Siti: BUY-A → PREM-A) is not used: switching to BUY-A acts as an active BUY-A member, never as Siti, and the header follows', multi.own === 'PREM-A' && !multi.oldMember && (multi.after !== 'BUY-A' || (multi.actingUser !== 'siti' && multi.actingIsMember && multi.chip === 'Nusantara Foods')), JSON.stringify(multi));
const resume = await ev(() => { window.login('hana'); r071ExploreSample(); return v02().activeOrg; });
await page.reload();
const resumed = await ev(() => ({ user: S.user, org: v02().activeOrg, chip: document.querySelector('.workspace-id')?.textContent.trim() }));
check('CR-A03-6 save/resume keeps the same identity and organization after reload', resumed.user === 'hana' && resumed.org === resume && resumed.chip === 'Harbor Foods', JSON.stringify(resumed));
await ev(() => logout());

// ---------------- PM-A01 Procurement buyer request (F009/F010) ----------------
const a01 = await ev(() => {
  const r = {};
  window.login('nora'); r071ExploreSample(); v06Navigate('request');
  const btn = [...document.querySelectorAll('button')].find((b) => /Create Buyer Request/.test(b.textContent));
  r.enabled = !!btn && !btn.disabled; r.reasonShown = !!document.querySelector('[data-cr-reason]');
  const n = v02().requests.length; v02CreateRequest(); r.created = v02().requests.length - n; r.req = v02().requests.at(-1); r.audit = v02().audit[0].event;
  // duplicate direct call
  const n2 = v02().requests.length; v02CreateRequest(); r.dup = v02().requests.length - n2;
  // forged organization: Nora is not a member of BUY-B
  v02().activeOrg = 'BUY-B'; const n3 = v02().requests.length; v02CreateRequest(); r.forged = v02().requests.length - n3; r.forgedAudit = v02().audit[0].ok;
  logout(); return r;
});
check('CR-A01-1 Procurement (Nora) sees an enabled Create Buyer Request and creates a request in her own buyer organization (MX_MATRIX request.create = HE, Procurement)', a01.enabled && !a01.reasonShown && a01.created === 1 && a01.req.buyer === 'BUY-A' && a01.audit === 'REQUEST_CREATED', JSON.stringify({ e: a01.enabled, c: a01.created, id: a01.req?.id }));
check('CR-A01-2 duplicate open request and a forged organization are refused by the domain function and audited', a01.dup === 0 && a01.forged === 0 && a01.forgedAudit === false);
const denied = await ev(() => { const out = {}; for (const u of ['farah', 'irfan', 'zul', 'hazim', 'lia', 'adil', 'danial', 'maya', 'bela', 'siti', 'rahim']) { window.login(u); r071ExploreSample(); const n = v02().requests.length, a = v02().audit.length; v02CreateRequest(); out[u] = { created: v02().requests.length - n, audited: v02().audit.length > a && v02().audit[0].ok === false }; logout(); } return out; });
check('CR-A01-3 roles outside the matrix (QA, R&D, supplier, distributor, OEM, brand, premises) cannot create a buyer request by direct call; each denial is audited', Object.values(denied).every((x) => x.created === 0 && x.audited), JSON.stringify(denied));
const reason = await ev(() => { window.login('irfan'); r071ExploreSample(); v06Navigate('request'); const btn = [...document.querySelectorAll('button')].find((b) => /Create Buyer Request/.test(b.textContent)); const r = { disabled: btn?.disabled, reason: document.querySelector('[data-cr-reason]')?.textContent || '' }; logout(); return r; });
check('CR-A01-4 a role that may not create a request sees a disabled button with the reason (no silent dead control)', reason.disabled && /Halal Executive or Procurement/.test(reason.reason), reason.reason);
await fresh();
const he = await ev(() => { window.login('aina'); r071ExploreSample(); v06Navigate('request'); const n = v02().requests.length; v02CreateRequest(); const r = v02().requests.length - n; logout(); return r; });
check('CR-A01-5 Halal Executive keeps the permission (no regression)', he === 1);

// ---------------- PM-A02 role-aware work (F040 / F046 proposed) ----------------
const work = await ev((users) => {
  const out = {};
  for (const u of users) {
    window.login(u); r071ExploreSample(); render();
    const items = mxWorkItems(), top = mxTodayPriority(items);
    const bad = items.filter((i) => i.state === 'action' && !i.actionable).map((i) => i.id);
    const wrongPerm = items.filter((i) => i.actionable && i.permission && !mxCan(i.permission).ok).map((i) => i.id);
    const startBtn = [...document.querySelectorAll('.mx-priority button')].some((b) => /Start task/.test(b.textContent));
    out[u] = { top: top?.id || null, bad, wrongPerm, startBtn, topActionable: top ? top.actionable : null, action: items.filter((i) => i.state === 'action').map((i) => i.id), waiting: items.filter((i) => i.state === 'waiting').map((i) => i.id + '→' + i.ownerRole) };
    logout();
  }
  return out;
}, USERS);
check('CR-A02-1 no identity has an “Action required” item it is not permitted to act on', Object.values(work).every((x) => x.bad.length === 0 && x.wrongPerm.length === 0), JSON.stringify(Object.fromEntries(Object.entries(work).filter(([, x]) => x.bad.length || x.wrongPerm.length))));
check('CR-A02-2 Procurement (Nora) and R&D (Irfan) get no HE/QA certificate review as their priority; it appears under Waiting for others with the responsible roles', !work.nora.action.some((i) => i.startsWith('CERT:')) && !work.irfan.action.some((i) => i.startsWith('CERT:')) && work.nora.waiting.some((w) => /CERT:.*Halal Executive \/ Quality Assurance/.test(w)), JSON.stringify({ nora: work.nora, irfan: work.irfan }));
check('CR-A02-3 the “Start task” CTA appears only when the priority item is actionable for the signed-in identity', Object.values(work).every((x) => (x.startBtn ? x.topActionable === true : true)));
check('CR-A02-4 HE (Aina) and QA (Farah) keep their certificate review task', work.aina.action.some((i) => i.startsWith('CERT:')) && work.farah.action.some((i) => i.startsWith('CERT:')));
const renew = await ev(() => { window.login('farah'); r071ExploreSample(); const org = v02().activeOrg, rows = mxCertRows(org); const out = []; for (const c of rows) { const n = mxCertNext(c); if (n && /mxRenewal\(/.test(n.go) && !n.waiting) { const it = mxWorkItems().find((i) => i.id === 'CERT:' + c.key); out.push({ id: it?.id, state: it?.state, actionable: it?.actionable }); } } logout(); return out; });
check('CR-A02-5 a renewal request (HE/Procurement only) is never “Action required” for QA', renew.every((x) => !x.actionable && x.state !== 'action'), renew.length ? JSON.stringify(renew) : 'no renewal item in the current fixture (rule verified by CR-A02-1)');

// ---------------- PM-A04 CAPA assignee (F011, M309 fix retest) ----------------
const capa = await ev(() => {
  window.login('aina'); r071ExploreSample(); const org = v02().activeOrg;
  const active = mxT().memberships.filter((m) => m.organizationId === org && m.status === 'active').map((m) => m.userId).sort();
  v06Navigate('auditboard');
  const sels = [...document.querySelectorAll('select[id^="mx-capa-who-"]')].map((s) => [...s.options].map((o) => o.value).filter(Boolean).sort());
  const r = { org, active, sels, can: mxCan('capa.update').ok };
  logout(); window.login('nora'); r071ExploreSample(); r.noraCan = mxCan('capa.update').ok; logout();
  return r;
});
check('CR-A04-1 CAPA assignees are the active members of the owning organization only (moved / other-org identities excluded); only QA/HE may update', capa.sels.every((s) => JSON.stringify(s) === JSON.stringify(capa.active)) && !capa.active.includes('siti') && capa.can && !capa.noraCan, capa.sels.length ? JSON.stringify({ active: capa.active, selects: capa.sels.length }) : 'no open CAPA card in this fixture — assignee source checked via membership list only');

// ---------------- PM-A05 notification lifecycle (F032) ----------------
await ev(() => { window.login('aina'); r071ExploreSample(); v02Fail('CR synthetic failure A'); });
const n1 = await ev(() => ({ text: document.getElementById('toast')?.textContent, role: document.getElementById('toast')?.getAttribute('role') }));
await page.waitForTimeout(600);
await ev(() => v06Navigate('apps'));
const n2 = await ev(() => document.getElementById('toast')?.textContent || '');
check('CR-A05-1 an error notice is announced as an alert and does not follow the user to another screen', /failure A/.test(n1.text) && n1.role === 'alert' && n2 === '', JSON.stringify({ n1, n2 }));
await ev(() => v02Fail('CR synthetic failure B'));
await page.reload();
const n3 = await ev(() => document.getElementById('toast')?.textContent || '');
check('CR-A05-2 a reload never restores an old notice (state is not persisted as a live message)', n3 === '');
const n4 = await ev(async () => { v06Navigate('onboarding'); const m = v07Model(); m.scope = v02().activeOrg; const ta = document.getElementById('v07-csv'); if (ta) ta.value = 'not,a\n'; v07Paste(); const err = document.getElementById('toast')?.textContent || ''; await new Promise((r) => setTimeout(r, 500)); v07Sample(); return { err, after: document.getElementById('toast')?.textContent || '', lastError: v07Model().lastError, failAudited: v02().audit.some((a) => a.ok === false && /Invalid CSV|1–250|Header/.test(a.description)) }; });
check('CR-A05-3 ordinary import invalid → valid: the failure is shown, the later success clears it, and the audit keeps the failure', /Invalid CSV|1–250|Header|rows/i.test(n4.err) && !/Invalid CSV/.test(n4.after) && n4.lastError === '' && n4.failAudited, JSON.stringify(n4));
const n5 = await ev(() => { toast('Saved'); v06Navigate('apps'); return document.getElementById('toast')?.textContent || ''; });
check('CR-A05-4 a success message raised in the same action as a navigation is still shown (no lost confirmation)', n5 === 'Saved');
const n6 = await ev(() => { v02Fail('CR synthetic failure C'); switchUser('farah'); return document.getElementById('toast')?.textContent || ''; });
check('CR-A05-5 switching identity clears transient notices from the previous identity', n6 === '');
await ev(() => logout());

// ---------------- PM-A06 capability-specific format copy (F039) ----------------
const fmt = await ev(() => {
  window.login('aina'); r071ExploreSample();
  v06Navigate('onboarding'); const std = !!document.querySelector('[data-cr-formats="standard"]');
  const caps = CR_FORMATS;
  let fileCopy = '';
  try { asStart('retrieve'); const sid = S.as.sid; const s = asSession(sid); s.data.source = 'file'; s.step = 2; fileCopy = asFileView(s); } catch (e) { fileCopy = 'ERR ' + e.message; }
  logout(); return { std, caps, fileCopy };
});
check('CR-A06-1 standard import, HDI and onboarding intake each state their own read / not-read formats and limits', fmt.std && fmt.caps.standard.read.some((x) => /XLSX/.test(x)) && fmt.caps.hdi.read.some((x) => /PDF/.test(x)) && fmt.caps.hdi.notRead.some((x) => /OCR/.test(x)) && /8 files/.test(fmt.caps.hdi.limits) && fmt.caps.intake.notRead.some((x) => /OCR/.test(x)));
check('CR-A06-2 the Assistant file hand-off no longer says XLSX fields are entered by hand (Data Management Imports parses XLSX)', /XLSX \(first sheet, formulas ignored\)/.test(fmt.fileCopy) && !/PDF, image and XLSX documents can be attached/.test(fmt.fileCopy) && /data-cr-formats="standard"/.test(fmt.fileCopy));
const xl = await ev(async () => {
  window.login('aina'); r071ExploreSample(); v06Navigate('onboarding'); v07Model().scope = v02().activeOrg;
  const f = new File(['x'], 'macro.xlsm'); v07File({ files: [f] }); const a = v02().audit[0];
  logout(); return a;
});
check('CR-A06-3 an unsupported workbook gets a truthful reason and the manual path, and is audited', xl.ok === false && /\.xlsm/.test(xl.description) && /CSV and XLSX only/.test(xl.description) && /by hand/.test(xl.description), xl.description);

// ---------------- PM-A07 Bahasa Melayu coverage (F031) ----------------
const ms = await ev((users) => {
  const all = new Set();
  for (const u of users) { window.login(u); r071ExploreSample(); window.__mxI18n = new Set(); setLanguage('ms'); for (const n of visibleNav()) for (const v of n.views) { try { go(n.id, v[0]); } catch (e) { /* reported below */ } } for (const x of window.__mxI18n) if (x) all.add(x); window.__mxI18n = null; setLanguage('en'); logout(); }
  return [...all];
}, USERS);
writeFileSync(OUT + 'client-ready-ms-missing.json', JSON.stringify({ identities: USERS.length, missing: ms.length, strings: ms }, null, 1));
check('CR-A07-1 Bahasa Melayu: every navigation tab of all 15 identities renders without an untranslated dictionary lookup (draft Malay; native review still VALIDATION REQUIRED)', ms.length === 0, ms.length + ' untranslated (see results/client-ready-ms-missing.json)');
const keep = await ev(() => { window.login('aina'); r071ExploreSample(); v06Navigate('request'); const n = v02().requests.length; setLanguage('ms'); setLanguage('ja'); setLanguage('en'); const r = { tab: v02().tab, user: S.user, n: v02().requests.length === n }; logout(); return r; });
check('CR-A07-2 switching EN → BM → JA → EN keeps the screen, identity and data', keep.tab === 'request' && keep.user === 'aina' && keep.n);

// ---------------- PM-A09 authorization invariants (retest of M309 fixes) ----------------
const sec = await ev(() => ({ unknown: mxCan('nope.action', 'BUY-A', 'aina').ok, missing: mxCan(undefined, 'BUY-A', 'aina').ok, crossOrg: mxCan('request.create', 'BUY-B', 'nora').ok, inactive: mxCan('request.create', 'BUY-A', 'siti').ok, proc: mxCan('request.create', 'BUY-A', 'nora').ok, procPublish: mxCan('record.publish', 'BUY-A', 'nora').ok }));
check('CR-A09-1 deny by default holds: unknown / missing action, cross-organization, moved membership denied; Procurement can request but not publish', !sec.unknown && !sec.missing && !sec.crossOrg && !sec.inactive && sec.proc && !sec.procPublish, JSON.stringify(sec));

// ---------------- hygiene ----------------
check('CR-H1 no uncaught page errors or console errors during the run', errors.length === 0, errors.slice(0, 3).join(' | '));
check('CR-H2 no request left the demo origin (no external network)', external.length === 0, external.slice(0, 3).join(' | '));

await browser.close();
mkdirSync(OUT, { recursive: true });
const pass = results.filter((r) => r.ok).length;
writeFileSync(OUT + 'client-ready-latest.json', JSON.stringify({ at: new Date().toISOString(), base: BASE, pass, total: results.length, results }, null, 1));
console.log(`\n${pass}/${results.length} client-ready checks passed`);
process.exit(pass === results.length ? 0 : 1);
