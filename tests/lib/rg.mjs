// Drives the regulatory and industry record screens of Ver 2.7 like a person: menu, chips, form fields and buttons.
import * as S from './steps.mjs';
const TAB = { rgrules: 'Regulatory library', rgcontrol: 'Control registers', rgind: 'Industry records' };
export const rgUi = (u) => {
  const p = u.page, r = {
    // The second identity list holds the companies that were added for the other schemes.
    async as(id) { const s = p.locator('#rg-identity'); if (!(await s.isVisible())) await p.locator('summary', { hasText: 'Demo controls' }).first().click(); await s.selectOption(id); await p.click('[data-rg="identity|rg-identity"]'); },
    async signIn(id) { await p.selectOption('#rg-login-identity', id); await p.click('[data-rg="identity|rg-login-identity"]'); },
    tabOf: (t) => u.ev((t) => ({ rules: 'rgrules', control: 'rgcontrol', share: 'rgcontrol', industry: 'rgind' })[RG.types[t].group], t),
    async at(t, scheme) { const tab = await r.tabOf(t), brand = await u.ev(() => mxOrgKind(v02().activeOrg) === 'brand'); await u.nav('Halal Operations', brand ? 'Shared with us' : TAB[tab]); if (scheme && await p.locator(`[data-rg="scheme|${scheme}"]`).count()) await p.click(`[data-rg="scheme|${scheme}"]`); await p.click(`[data-rg="type|${t}"]`); },
    async samples() { await u.nav('Halal Operations', 'Industry records'); await p.click('[data-rg="samples|"]'); },
    async fill(values, pre = 'rg-f-') {
      for (const [k, v] of Object.entries(values)) {
        const el = p.locator('#' + pre + k); await el.waitFor(); const kind = await el.evaluate((n) => (n.classList.contains('rg-rows') ? 'rows' : n.classList.contains('rg-checks') ? 'checks' : n.type === 'checkbox' ? 'box' : n.tagName));
        if (kind === 'rows') for (let i = 0; i < v.length; i++) { if (!(await p.locator(`#${pre}${k} > .rg-row`).nth(i).count())) await p.click(`#${pre}${k}-add`); for (const [c, x] of Object.entries(v[i])) await r.fill({ [c]: x }, `${pre}${k}-${i}-`); }
        else if (kind === 'checks') { while (await el.locator('input:checked').count()) await el.locator('input:checked').first().uncheck(); for (const x of v) await el.locator(`input[value="${x}"]`).check(); } else if (kind === 'box') await el.setChecked(v); else if (kind === 'SELECT') await el.selectOption(v); else await el.fill(String(v));
      }
    },
    async evidence(list) { for (let i = 0; i < list.length; i++) { const [ref, exp] = list[i]; if (!(await p.locator('#rg-ev-ref-' + i).count())) await p.click('[data-rg="evadd|"]'); await p.fill('#rg-ev-ref-' + i, ref); if (exp === 'none') await p.check('#rg-ev-none-' + i); else if (exp) await p.fill('#rg-ev-exp-' + i, exp); } },
    async save() { await p.click('#rg-save'); return (await p.locator('#rg-detail').count()) ? p.locator('#rg-detail').getAttribute('data-rg-id') : ''; },
    // Returns the ID of the new record, or '' when the save was refused and the form is still open.
    async create(t, f, { fac, ev, scheme } = {}) { await r.at(t, scheme); if (await p.locator('#rg-detail').count()) await p.click('[data-rg="back|"]'); await p.click('#rg-new'); if (fac) await p.selectOption('#rg-fac', fac); await r.fill(f); if (ev) await r.evidence(ev); return r.save(); },
    async open(id, scheme) { if ((await p.locator(`#rg-detail[data-rg-id="${id}"]`).count())) return; const t = await u.ev((id) => RG.raw(id).t, id); await r.at(t, scheme); if (await p.locator('#rg-detail').count()) await p.click('[data-rg="back|"]'); await p.locator(`main [data-rg="open|${id}"]`).first().click(); },
    async edit(id, f, { ev, scheme } = {}) { await r.open(id, scheme); await p.click('#rg-edit'); await r.fill(f); if (ev) await r.evidence(ev); return r.save(); },
    canAct: (step) => p.locator(`[data-rg-step="${step}"]`).count().then((n) => n > 0),
    async act(id, step, { f, why, scheme } = {}) { await r.open(id, scheme); const box = p.locator(`[data-rg-stepbox="${step}"]`); if ((await box.count()) && !(await box.evaluate((n) => n.open))) await box.locator('summary').click(); if (f) await r.fill(f, 'rg-s-' + step + '-'); if (why) await p.fill('#rg-why-' + step, why); await p.click(`[data-rg-step="${step}"]`); return r.status(id); },
    status: (id) => u.ev((id) => RG.raw(id)?.status, id), state: (id) => u.ev((id) => RG.state(RG.raw(id)).code, id), rec: (id) => u.ev((id) => JSON.parse(JSON.stringify(RG.raw(id))), id), problems: () => p.locator('[data-rg-problem]').evaluateAll((l) => l.map((n) => n.dataset.rgProblem)), warns: () => p.locator('[data-rg-warn]').evaluateAll((l) => l.map((n) => n.dataset.rgWarn)),
    // Preparer submits, another person accepts.
    async accept(id, prep, rev, scheme) { await prep(); await r.act(id, 'submit', { scheme }); await rev(); return r.act(id, 'accept', { scheme }); },
    find: (t, org) => u.ev(([t, o]) => RG.store().records.filter((x) => x.t === t && x.org === o).map((x) => x.id), [t, org]),
    async link(t, id) { await p.selectOption('#rg-link-' + t, id); await p.click(`[data-rg-linkbtn="${t}"]`); },
    // A complete application with linked records, through the existing application screens.
    async application({ name, scheme, fac, skus = [], docs, records, he, qa, fields, finish = true }) {
      await he(); const id = await S.newApplication(u, { name, scheme, facility: fac }); await S.openApp(u, id, 'Applicant & facility'); if (skus.length) { await S.appTab(u, 'Products & ingredients'); for (const s of skus) await p.locator(`[data-sku-key="${s}"]`).check(); }
      await S.appTab(u, 'Evidence'); for (const d of docs) { await p.locator(`[data-ev-key="PDOC:${d}"]`).check(); const b = p.locator(`button[onclick="rsPremDocReview('${d}')"]`); if (await b.isEnabled()) await b.click(); } for (const x of records) await r.link(await u.ev((x) => RG.raw(x).t, x), x);
      if (fields !== false) await p.click('[data-rg="fillapp|"]'); await S.declarations(u); await S.appTab(u, 'Review & approval'); await u.btn('Submit for internal review'); if (!finish) return id; for (const who of [qa, he]) { await who(); await S.openApp(u, id, 'Review & approval'); await u.btn(/^Approve step/); } await S.openApp(u, id, 'Package & handoff'); return id;
    },
  };
  return r;
};
