// Reusable journey steps. Each one drives the visible interface only.
export async function openRequest(u, id, nav = ['MERANTI Connect', 'Evidence requests']) { await u.nav(...nav); await u.page.locator('main tr', { hasText: id }).locator('button', { hasText: /^Select$/ }).first().click(); }
export const newestRequest = (u) => u.ev(() => v02().requests.at(-1).id);
export async function supplierDelivers(u, id, { supplier = 'hazim', distributor = 'adil', renewed = null } = {}) {
  await u.as(supplier); await openRequest(u, id, ['MERANTI Connect', 'Customer requests']); await u.nav('MERANTI Connect', 'Evidence review');
  if (await u.has('Supplier responds')) await u.btn('Supplier responds');
  if (renewed) { await u.fill('cf-rc-cert', renewed.cert); if (renewed.issuer) await u.fill('cf-rc-issuer', renewed.issuer); await u.fill('cf-rc-expiry', renewed.expiry); await u.btn('Save as new version'); }
  await u.btn('Simulate extraction'); await u.btn('Approve current evidence'); await u.btn('Grant exact');
  if (distributor) { await u.as(distributor); await openRequest(u, id, ['MERANTI Connect', 'Partner requests']); await u.nav('MERANTI Connect', 'Evidence delivery'); } else await u.nav('MERANTI Connect', 'Direct delivery');
  await u.btn('Attempt delivery');
}
export async function buyerAccepts(u, id, { he = 'aina', qa = 'farah' } = {}) {
  await u.as(he); await openRequest(u, id); await u.nav('Halal Operations', 'SKU impact & mapping'); await u.btn('Validate mappings'); await u.btn('Acknowledge evidence');
  await u.as(qa); await openRequest(u, id); await u.nav('Halal Operations', 'Internal QA & HE approvals'); await u.fill('v02-cause', 'New certificate version received'); await u.fill('v02-plan', 'Compare scope and update linked records'); await u.fill('v02-proof', 'Certificate and scope compared line by line'); await u.btn('QA verifies effectiveness');
  await u.as(he); await openRequest(u, id); await u.nav('Halal Operations', 'Internal QA & HE approvals'); await u.btn('HE closes internal workflow');
}
export async function openApp(u, id, tab) {
  await u.nav('Halal Operations', 'Applications'); const back = u.page.locator('main button', { hasText: '← All applications' }); if (await back.count()) await back.first().click();
  await u.page.locator('main tr', { hasText: id }).first().locator('button', { hasText: /^Open$/ }).click(); if (tab) await appTab(u, tab);
}
export const appTab = (u, tab) => u.page.locator('main button').filter({ hasText: new RegExp('^\\s*' + tab.replace(/[&]/g, '\\$&') + '\\s*$') }).first().click();
export async function declarations(u, { text = 'Recorded for the demo' } = {}) {
  const p = u.page; await appTab(u, 'Declarations');
  for (const i of await p.locator('main input[id^="rs-f-"]:visible, main textarea[id^="rs-f-"]:visible').all()) if (!(await i.inputValue())) await i.fill(text);
  for (const s of await p.locator('main select[id^="rs-f-"]:visible').all()) if (!(await s.inputValue())) await s.selectOption({ index: 1 });
  for (const c of await p.locator('main input[type=checkbox][id^="rs-d-"]:visible').all()) if (!(await c.isChecked())) await c.check();
  await u.btn('Save declarations');
}
export async function review(u, id, users = ['farah', 'aina']) { for (const who of users) { await u.as(who); await openApp(u, id, 'Review & approval'); await u.btn(/^Approve/); } }
export const app = (u, id) => u.ev((x) => { const a = rsApp(x); return a && JSON.parse(JSON.stringify({ id: a.id, stage: a.internalStage, ext: a.externalStatus, version: a.version, type: a.type, docs: a.docs, skus: a.skus, impactIds: a.impactIds || [], open: rsReadiness(a).filter((r) => !r.ok).map((r) => r.id), buyer: a.buyer, facility: a.facility, scheme: a.scheme, history: (a.history || []).map((h) => h.event) })); }, id);
export async function fillMock(u) {
  const p = u.page; for (let i = 0; i < 3 && !(await u.has('Prepare field mapping')); i++) await u.btn(/^← Back$/);
  await u.btn('Prepare field mapping'); await p.waitForFunction(() => asSession(S.as.sid).data.preview);
  await u.btn('Continue to approval'); await u.btn('Confirm transfer'); await u.btn('Fill approved fields'); await p.waitForFunction(() => asSession(S.as.sid).data.results); await u.btn('Verify again'); await u.btn('Save result');
}
export async function handoff(u) { await u.btn('Run simulated handoff'); }
export async function registerCompany(u, { name = 'Mei Tan', email = 'mei@demo.example', company, facility, scheme, track = 'new' }) {
  const p = u.page, c = (t) => p.locator('button:visible', { hasText: t }).first().click();
  await c('Create a new demo account'); await p.fill('#r08-name', name); await p.fill('#r08-email', email); await c(/^Continue/); await p.fill('#r08-code', '246810'); await c(/^Continue/);
  await p.fill('#r08-company', company); await p.fill('#r08-facility', facility); if (scheme) await p.selectOption('#r08-scheme', scheme); await c(/^Continue/); await p.locator(`input[name="r08-track"][value="${track}"]`).check(); await c(/^Continue/);
  if (track !== 'connect') { await c('Continue with an empty workspace'); if (await p.locator('h1', { hasText: 'Bring your existing' }).count()) await c(/^Continue/); }
  await c('Open my Dashboard'); await u.explore();
}
export async function addMaterial(u, m) { await u.nav('Halal Operations', 'Ingredients & products'); await u.openForm('Add supplier and ingredient'); for (const [k, v] of Object.entries(m)) await u.fill('cf-mat-' + k, v); await u.btn('Add to my records'); return u.ev((n) => v02().ingredients.filter((i) => i.name === n).at(-1)?.id, m.name); }
export async function addBom(u, sku, name, ing) { await u.nav('Halal Operations', 'Ingredients & products'); await u.openForm('Add product / BOM line'); await u.fill('cf-bom-sku', sku); await u.fill('cf-bom-name', name); await u.pick('cf-bom-ing', ing); await u.btn('Add BOM line'); }
export async function reviewCertificate(u, name) { await u.nav('Halal Operations', 'Documents & certificates'); const p = u.page; await p.locator('.mx-certtable button.mx-link', { hasText: name }).first().click(); for (const s of await p.locator('select[id^="mx-dim-"]').all()) await s.selectOption('verified'); await p.fill('#mx-dim-note', 'Checked against the certificate copy (synthetic)'); await u.btn('Save review'); }
export async function verifyIngredient(u, id) { await u.nav('Halal Operations', 'Ingredients & products'); await u.page.click(`[data-cf-verify="${id}"]`); }
export async function training(u) { await u.nav('Halal Operations', 'Training'); await u.fill('rs-tr-title', 'Halal awareness'); await u.fill('rs-tr-person', 'Production team'); await u.fill('rs-tr-expiry', '2027-12-31'); await u.btn('Add record'); await u.btn(/^Verify/); }
export async function newApplication(u, { name, scheme, facility = 'FAC-A1', type = 'New', parent }) {
  await u.nav('Halal Operations', 'Applications'); const back = u.page.locator('main button', { hasText: '← All applications' }); if (await back.count()) await back.first().click();
  await u.btn('New application'); await u.pick('rs-new-type', type); if (parent) await u.pick('rs-new-parent', parent); await u.fill('rs-new-name', name); if (scheme) await u.pick('rs-new-scheme', scheme);
  if (await u.page.locator('select#rs-new-facility').count()) await u.pick('rs-new-facility', facility); else await u.fill('rs-new-facility', facility); await u.btn('Create draft'); return u.ev((n) => v02().applications.filter((a) => a.name === n).at(-1)?.id, name);
}
export async function setBox(u, selector, on = true) { const b = u.page.locator(selector); if ((await b.count()) && (await b.isChecked()) !== on) await b.click(); }
export async function decide(u, id, who, button, comment) { await u.as(who); await openApp(u, id, 'Review & approval'); if (comment) await u.fill('rs-comment', comment); await u.btn(button); }
