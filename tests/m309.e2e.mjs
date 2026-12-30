// M309 integrated master: authorization (SEC), information architecture (IA), Data Management (DATA)
// and shared-task (FLOW) checks. Synthetic data only; browser simulation, not server-side security.
// Usage:  node tests/serve.mjs 8096 &   then   BASE=http://localhost:8096/ node tests/m309.e2e.mjs
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:8096/';
const results = [];
const check = (id, ok, detail = '') => { results.push({ id, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${detail ? ' — ' + detail : ''}`); };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const ev = (f, a) => page.evaluate(f, a);
await page.goto(BASE);
await ev(() => { login('aina'); r071ExploreSample(); });

// ---------- SEC: deny by default ----------
const sec = await ev(() => ({
  unknown: mxCan('record.delete_everything', 'BUY-A', 'aina').ok,
  malformed: mxCan('Record Publish', 'BUY-A', 'aina').ok,
  missing: mxCan(undefined, 'BUY-A', 'aina').ok,
  unknownOrg: mxCan('record.publish', 'NOPE-1', 'aina').ok,
  known: mxCan('record.publish', 'BUY-A', 'aina').ok,
  qaPublish: mxCan('record.publish', 'BUY-A', 'farah').ok,
  crossOrg: mxCan('record.publish', 'BUY-B', 'aina').ok,
  operator: mxCan('import.review', 'BUY-A', 'sachio').ok,
}));
check('SEC-01 unknown, malformed and missing action keys are denied', !sec.unknown && !sec.malformed && !sec.missing, JSON.stringify(sec));
check('SEC-02 unknown organization denied; known action for the right role still allowed', !sec.unknownOrg && sec.known);
check('SEC-03 role, cross-organization and operator denials hold', !sec.qaPublish && !sec.crossOrg && !sec.operator);
const nonMember = await ev(() => { switchUser('hazim'); v02().activeOrg = 'BUY-A'; const n = v02().audit.length; const r = v02Act(['Supplier QA'], null); return { r, audited: v02().audit.length > n && /no active membership/.test(v02().audit[0].description) }; });
check('SEC-04 workflow action by a non-member is denied and audited (membership role, not persona label)', nonMember.r !== true && nonMember.audited);
const regGuard = await ev(() => { const q = r08(); const saved = { w: q.workspaceCreated, o: q.org }; q.workspaceCreated = false; q.org = ''; const before = JSON.stringify(v07Model().drafts); const r = r09EditRow('ROW-X', 'name', 'x'); const r2 = mxSetClassification('ROW-X', 'Certificate'); q.workspaceCreated = saved.w; q.org = saved.o; return r === false && r2 === false && JSON.stringify(v07Model().drafts) === before; });
check('SEC-05 onboarding mutations without a created workspace are denied and change nothing', regGuard);

// ---------- IA: canonical navigation per organization type ----------
const ia = await ev(() => {
  const out = {};
  for (const [u, o] of [['aina', 'BUY-A'], ['farah', 'BUY-A'], ['nora', 'BUY-A'], ['hazim', 'SUP-A'], ['adil', 'DIST-A'], ['maya', 'OEM-A'], ['bela', 'BRAND-A'], ['siti', 'PREM-A'], ['sachio', null]]) {
    v02Role(u, o);
    const groups = visibleNav();
    const tabs = groups.flatMap((g) => g.views.map((v) => v[0].slice(4)));
    const bad = [];
    for (const t of tabs) { if (!v06AllowedTab(t)) bad.push(t + ':denied'); v02().tab = t; S.view = 'v02studio'; render(); const h = document.querySelector('h1')?.innerText || ''; const eb = document.querySelector('.eyebrow')?.innerText || ''; if (!h || /AI HALAL/i.test(eb)) bad.push(t + ':heading'); }
    const all = ['apps', 'records', 'certificates', 'renewals', 'auditboard', 'training', 'impact', 'review', 'request', 'evidence', 'grant', 'delivery', 'onboarding', 'reviewinbox', 'connected', 'importhistory', 'agentprojects', 'setup', 'work'];
    const leak = all.filter((t) => !tabs.includes(t) && v06AllowedTab(t));
    out[u] = { org: v02().activeOrg, groups: groups.map((g) => g.en), tabs, bad, leak };
  }
  return out;
});
check('IA-01 manufacturer: Home · Halal Operations · MERANTI Connect · Data Management · AI Assistant · Organization & Settings · Demo tools', JSON.stringify(ia.aina.groups) === JSON.stringify(['Home', 'Halal Operations', 'MERANTI Connect', 'Data Management', 'AI Assistant', 'Organization & Settings', 'Demo tools']), ia.aina.groups.join(' / '));
check('IA-02 Data Management holds Imports, Review Inbox, Connected sources and Import History; Impact and internal approvals sit in Halal Operations', ['onboarding', 'reviewinbox', 'connected', 'importhistory', 'impact', 'review'].every((t) => ia.aina.tabs.includes(t)));
check('IA-03 every organization type has its own navigation (supplier, distributor, OEM, brand owner, food premises)', ia.hazim.groups.includes('Halal Operations') && ia.hazim.tabs.includes('grant') && ia.adil.tabs.includes('delivery') && !ia.adil.tabs.includes('grant') && ia.maya.org === 'OEM-A' && ia.bela.org === 'BRAND-A' && ia.siti.org === 'PREM-A' && ia.siti.tabs.includes('apps') && !ia.siti.tabs.includes('records'));
// Spec change 2026-12-08 (CEO decision on the Restore Core Halal OS work): Food Premises now has its own Applications workspace (SC02).
// Previously this asserted that premises had NO 'apps' tab; it now asserts the premises workspace exists and still has no manufacturer record tabs.
check('IA-04 every visible tab opens with a MERANTI heading for every persona', Object.values(ia).every((x) => x.bad.length === 0), JSON.stringify(Object.fromEntries(Object.entries(ia).map(([k, v]) => [k, v.bad]))));
check('IA-05 no tab outside the persona\'s navigation is reachable (deny by default)', Object.values(ia).every((x) => x.leak.length === 0), JSON.stringify(Object.fromEntries(Object.entries(ia).map(([k, v]) => [k, v.leak]))));
check('IA-06 Procurement sees no Data Management (cannot review imports)', !ia.nora.groups.includes('Data Management'));
check('IA-07 operator sees only Home, Organization & Settings and Demo tools', JSON.stringify(ia.sachio.groups) === JSON.stringify(['Home', 'Organization & Settings', 'Demo tools']));
const prem = await ev(() => { const t = mxT(); const old = t.memberships.find((m) => m.userId === 'siti' && m.organizationId === 'BUY-A'); return { moved: old?.status === 'moved' && old.movedTo === 'PREM-A', active: mxMemberOrgs('siti'), kind: mxOrgKind('PREM-A'), buyA: mxCan('agent.use', 'BUY-A', 'siti').ok }; });
check('IA-08 Food Premises is its own organization; the old manufacturer membership is kept as history, not deleted', prem.moved && JSON.stringify(prem.active) === '["PREM-A"]' && prem.kind === 'premises' && !prem.buyA, JSON.stringify(prem));
const title = await ev(() => { v02Role('aina', 'BUY-A'); v06Navigate('certificates'); return { h1: document.querySelector('h1').innerText, eb: document.querySelector('.eyebrow').innerText }; });
check('IA-09 page title is the screen name and the eyebrow names the navigation group', title.h1 === 'Documents & certificates' && /MERANTI \/ HALAL OPERATIONS/i.test(title.eb), JSON.stringify(title));
const ja = await ev(() => { S.lang = 'ja'; render(); const t = document.querySelector('.side')?.innerText || ''; S.lang = 'en'; render(); return t; });
check('IA-10 navigation is translated (Japanese)', ['ハラール業務', 'データ管理', '組織・設定'].every((s) => ja.includes(s)));

// ---------- DATA + FLOW: Review Inbox, Import History, shared task ----------
await ev(() => { v02Role('farah', 'BUY-A'); v07Sample(); });
const inbox = await ev(() => { v06Navigate('reviewinbox'); const rows = document.querySelectorAll('#app table tbody tr').length; const waiting = v07Model().drafts.filter((r) => r.org === 'BUY-A' && r.status === 'Needs review').length; const task = mxWorkItems().find((i) => i.id === 'DATA:BUY-A'); return { rows, waiting, h1: document.querySelector('h1').innerText, task: task && { actionable: task.actionable, go: task.go } }; });
check('DATA-01 staged rows appear in the Review Inbox', inbox.h1 === 'Review Inbox' && inbox.waiting > 0 && inbox.rows >= inbox.waiting, JSON.stringify(inbox));
check('FLOW-01 rows waiting for review become an actionable shared task for QA that opens the Review Inbox', inbox.task?.actionable === true && /reviewinbox/.test(inbox.task.go));
const verify = await ev(() => { const row = v07Model().drafts.find((r) => r.org === 'BUY-A' && r.status === 'Needs review' && !v07Issue(r, 'BUY-A').length); const qaPub = (v07Approve(row.id), v07Publish(row.id), row.status); return { id: row.id, qaPub }; });
check('DATA-02 QA verifies from the inbox but cannot publish', verify.qaPub === 'Verified for import');
const pub = await ev((id) => { v02Role('aina', 'BUY-A'); v07Publish(id); const row = v07Model().drafts.find((r) => r.id === id); v06Navigate('importhistory'); const txt = document.querySelector('#app').innerText; return { status: row.status, h1: document.querySelector('h1').innerText, hasJob: /IMPORT-\d+/.test(txt), hasEvent: /IMPORT_PUBLISHED/.test(txt) }; }, verify.id);
check('DATA-03 Halal Executive publishes; Import History shows the job and the audited publish', pub.status === 'Published' && pub.h1 === 'Import History' && pub.hasJob && pub.hasEvent, JSON.stringify(pub));
const sup = await ev(() => { v02Role('hazim', 'SUP-A'); const n = v02().audit.length; const allowed = v06AllowedTab('reviewinbox'); v06Navigate('reviewinbox'); return { allowed, tab: v02().tab, denied: v02().audit.length > n }; });
check('DATA-04 supplier cannot open the Review Inbox (denied and audited)', !sup.allowed && sup.tab !== 'reviewinbox' && sup.denied, JSON.stringify(sup));
const reset = await ev(() => { v02Role('aina', 'BUY-A'); v02Reset(); return v02().orgs.some((o) => o.id === 'PREM-A') && mxMemberOrgs('siti').join() === 'PREM-A'; });
check('FLOW-02 workflow reset keeps the Food Premises organization and memberships', reset);
check('M309-00 no page errors', errors.length === 0, errors.join(' | '));

await browser.close();
const pass = results.filter((r) => r.ok).length;
console.log(`RESULT ${pass} / ${results.length}`);
process.exit(pass === results.length ? 0 : 1);
