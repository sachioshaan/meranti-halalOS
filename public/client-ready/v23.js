/* MERANTI platform Ver 2.3 candidate — client-ready demo completion (PM master 2026-12-23).
 * External same-origin script loaded after client-ready/cx.js and before `meranti-init` (no new inline code, no new
 * CSP exception). Requirement trace: docs/client-ready-v23/02_ISSUE_REGISTER.md.
 *
 * Boundaries kept here:
 *  - MX_MATRIX, review predicates, approval templates and grant scope are unchanged. New actions call mxCan / v02Act /
 *    rsCanPrepare again at the moment they run; nothing relies on a button being hidden.
 *  - One canonical store (D.v02). An "OS-only" supplier is a private record of one buyer (`privateTo`), never a Connect
 *    account: it has no members, no relationship and is invisible to every other organization.
 *  - The Assistant context only remembers where the person came from. It grants nothing and is re-checked on every use.
 * Synthetic data only. Browser simulation, not server-side security. */
(function () {
  'use strict';
  const V = (en, ja, ms) => L3(en, ja, ms);
  const esc = (v) => X(v);
  const frag = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content; };
  const html = (f) => { const d = document.createElement('div'); d.appendChild(f); return d.innerHTML; };
  const val = (id) => (document.getElementById(id)?.value || '').trim();
  const org = () => v02().activeOrg;
  const role = () => me().role;
  const q = (s) => "'" + String(s).replace(/[^\w:.\- ]/g, '') + "'";
  const isHeQa = () => ['Halal Executive', 'Quality Assurance'].includes(role());
  const field = (id, label, value, opts) => `<div class="field"><label for="${id}">${label}</label><input id="${id}" value="${esc(value || '')}" ${opts || ''}></div>`;
  const orgName = (id) => v02Org(id)?.name || id || '—';
  const focusSoon = (...sels) => setTimeout(() => { const el = sels.flat().map((s) => document.querySelector(s)).find(Boolean); if (!el) return; const box = el.closest('details:not([open])'); if (box) box.open = true; el.scrollIntoView({ block: 'center' }); el.classList.add('cx-target'); if (!el.matches('input,select,textarea,button,a[href]') && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }, 0);

  /* ================================================================ FIX-08 ownership migration (idempotent) */
  // Copies facility rows that only exist in the tenancy model into the facility register, and gives every legacy
  // record an owner. A record whose owner cannot be derived is never guessed: it is listed in d.cfQuarantine and hidden.
  function cfMigrate(d) {
    if (!d || d.cfScope === 1) return d;
    d.cfQuarantine = d.cfQuarantine || []; d.changeNotices = d.changeNotices || [];
    const known = new Set((d.orgs || []).map((o) => o.id)); let copied = 0, tagged = 0;
    const T = D.tenancy;
    for (const f of (T && T.facilities) || []) {
      const owner = f.organizationId || f.org; if (!owner) { d.cfQuarantine.push({ kind: 'facility', id: f.id || '?', reason: 'No owning organization' }); continue; }
      if (!known.has(owner)) { d.cfQuarantine.push({ kind: 'facility', id: f.id || '?', reason: 'Unknown organization ' + owner }); continue; }
      if (!f.name) continue;
      const reg = (d.rsFacilities = d.rsFacilities || {}), list = (reg[owner] = reg[owner] || []);
      if (list.some((x) => x.id === f.id || x.name.toLowerCase() === String(f.name).toLowerCase())) continue;
      list.push({ id: f.id, name: f.name, address: f.address || '', schemes: [], status: 'Active', origin: 'registration' }); copied++;
    }
    for (const [key, list] of [['capa', D.capas], ['training', D.training]]) for (const r of list || []) { if (r.org) { if (!known.has(r.org)) d.cfQuarantine.push({ kind: key, id: r.id, reason: 'Unknown organization ' + r.org }); continue; } r.org = 'BUY-A'; r.orgFrom = 'legacy single-company data'; tagged++; }
    d.cxMigrations = d.cxMigrations || [];
    d.cxMigrations.push({ id: 'cf-scope-1', at: rsNow(), facilities: copied, tagged, quarantined: d.cfQuarantine.length, rule: 'Legacy CAPA/training rows belong to the organization that owns the Ver 0.7.2 records; unknown owners are quarantined, not guessed' });
    d.cfScope = 1;
    return d;
  }
  const cfV02 = v02; v02 = function () { return cfMigrate(cfV02()); };
  window.cfMigrate = cfMigrate;

  /* ================================================================ OS-only materials (FIX-06, Assistant/OS without Connect) */
  function cfCanMaster() { return mxCan('bom.private').ok; }
  window.cfAddMaterial = function () {
    const o = org(), c = mxCan('bom.private'); if (!c.ok) return v02Fail(c.reason, 'Material');
    const f = { supplier: val('cf-mat-supplier'), maker: val('cf-mat-maker'), name: val('cf-mat-name'), cert: val('cf-mat-cert'), issuer: val('cf-mat-issuer'), expiry: val('cf-mat-expiry') };
    if (!f.supplier || !f.name) return v02Fail('Enter the supplier and the ingredient name.', 'Material');
    if (f.expiry && !mxValidDate(f.expiry)) return v02Fail('Enter a real calendar date (YYYY-MM-DD) for the expiry.', 'Material');
    const d = v02();
    let sup = d.orgs.find((x) => x.privateTo === o && mxSame(x.name, f.supplier));
    if (sup && d.ingredients.some((i) => i.buyer === o && mxSame(i.name, f.name) && d.products.find((p) => p.id === i.source)?.org === sup.id)) return v02Fail('This supplier and ingredient already exist in your records.', f.name);
    if (f.cert && mxProducts(o).some((p) => p.privateTo === o && p.cert && mxSame(p.cert, f.cert))) return v02Fail('This certificate number is already registered in your records.', f.cert);
    if (!sup) { sup = { id: mxUid('XSUP'), name: f.supplier, type: 'Supplier record (not connected)', kind: 'external', privateTo: o, facilities: 0 }; d.orgs.push(sup); }
    const p = { id: mxUid('XP'), org: sup.id, privateTo: o, name: f.name, manufacturer: f.maker || f.supplier, cert: f.cert, issuer: f.issuer, expiry: f.expiry, version: 1, approved: false, createdBy: S.user, createdAt: v02Now() };
    const i = { id: mxUid('ING'), buyer: o, name: f.name, source: p.id, status: 'Unverified', createdBy: S.user };
    d.products.push(p); d.ingredients.push(i);
    v02Audit('MATERIAL_ADDED', i.id, f.name + ' from ' + f.supplier + ' (own record, supplier not connected)' + (f.cert ? '' : '; certificate missing'));
    persist(); render(); return i.id;
  };
  // An ingredient that a connected supplier already lists: only the link is created, the supplier's record is not copied.
  window.cfAddConnected = function () {
    const o = org(), c = mxCan('bom.private'); if (!c.ok) return v02Fail(c.reason, 'Ingredient'); const d = v02(), p = mxProducts(o).find((x) => x.id === val('cf-con-product') && !x.privateTo), name = val('cf-con-name') || p?.name;
    if (!p) return v02Fail('Choose a supplier product.', 'Ingredient'); if (d.ingredients.some((i) => i.buyer === o && i.source === p.id && mxSame(i.name, name))) return v02Fail('This ingredient is already linked to this supplier product.', name);
    const i = { id: mxUid('ING'), buyer: o, name, source: p.id, status: 'Unverified', createdBy: S.user }; d.ingredients.push(i); v02Audit('INGREDIENT_ADDED', i.id, name + ' linked to ' + p.id); persist(); render(); return i.id;
  };
  window.cfAddBom = function () {
    const o = org(), c = mxCan('bom.private'); if (!c.ok) return v02Fail(c.reason, 'BOM');
    const d = v02(), sku = val('cf-bom-sku').toUpperCase(), name = val('cf-bom-name'), ing = val('cf-bom-ing');
    if (!/^[A-Z0-9][A-Z0-9\-_.]{1,29}$/.test(sku)) return v02Fail('Enter a SKU of 2 to 30 letters, digits, - _ or dots.', 'BOM');
    const cur = d.bom.find((b) => b.buyer === o && b.sku === sku); if (!cur && !name) return v02Fail('Enter the product name for a new SKU.', sku);
    if (!d.ingredients.some((x) => x.id === ing && x.buyer === o)) return v02Fail('Choose an ingredient of your organization.', sku);
    if (d.bom.some((b) => b.buyer === o && b.sku === sku && b.ingredient === ing)) return v02Fail('This ingredient is already in the BOM of ' + sku + '.', sku);
    d.bom.push({ id: mxUid('BOM'), buyer: o, sku, product: cur?.product || name, ingredient: ing, app: cur?.app || '', version: (cur?.version || 0) + 1 });
    d.bom.filter((b) => b.buyer === o && b.sku === sku).forEach((b) => { b.version = (cur?.version || 0) + 1; });
    for (const a of d.applications.filter((x) => x.buyer === o && mxActiveApp(x) && (x.skus || []).includes(sku))) rsTouch(a, 'BOM of ' + sku);
    v02Audit('BOM_LINE_ADDED', sku, (cur?.product || name) + ' uses ' + ing); persist(); render(); return true;
  };
  window.cfVerifyIngredient = function (id) {
    const o = org(), c = mxCan('cert.review'); if (!c.ok) return v02Fail(c.reason, id);
    const d = v02(), i = d.ingredients.find((x) => x.id === id && x.buyer === o); if (!i) return v02Fail('Ingredient not found in your organization.', id);
    const why = cfVerifyBlock(i); if (why) return v02Fail(why, id);
    i.status = 'Verified'; i.verifiedBy = S.user; i.verifiedAt = rsNow();
    v02Audit('INGREDIENT_VERIFIED', id, i.name + ' verified against reviewed evidence ' + i.source + ' (internal review)'); persist(); render(); return true;
  };
  function cfVerifyBlock(i) {
    const row = mxCertRows(i.buyer).find((r) => r.key === 'PRD:' + i.source);
    if (!row) return 'No supplier product is linked to this ingredient.';
    if (!row.certificate) return 'No certificate is recorded for this ingredient.';
    if (['expired', 'invalid', 'unknown'].includes(row.date.code)) return 'The certificate is expired or has no valid date.';
    if (!['Evidence Verified for Internal Use', 'Information Verified'].includes(row.evidence)) return 'Review the certificate evidence first (Documents & certificates).';
    if (v02().conflicts.some((x) => x.buyer === i.buyer && x.ingredient === i.id && x.state === 'Unresolved')) return 'Resolve the mapping discrepancy of this ingredient first.';
    return '';
  }
  window.cfVerifyBlock = cfVerifyBlock;
  window.cfRenewOwn = function (pid) {
    const o = org(), c = mxCan('cert.review'); if (!c.ok) return v02Fail(c.reason, pid);
    const p = v02().products.find((x) => x.id === pid && x.privateTo === o); if (!p) return v02Fail('Only a certificate kept in your own records can be updated here. Ask a connected supplier with an evidence request.', pid);
    const cert = val('cf-own-cert'), issuer = val('cf-own-issuer'), expiry = val('cf-own-expiry'), bad = cfRenewCheck(p, cert, expiry); if (bad) return v02Fail(bad, pid);
    const x = mxReviseProduct(p, { cert, issuer: issuer || p.issuer, expiry }, '', 'Renewed certificate recorded by the buyer');
    v02Audit('OWN_CERT_RENEWED', pid, 'v' + x.oldVersion + ' → v' + p.version + '; earlier version kept in history; evidence review required again'); persist(); render(); return true;
  };
  function cfRenewCheck(p, cert, expiry) {
    if (!cert) return 'Enter the number of the renewed certificate.';
    if (!mxValidDate(expiry)) return 'Enter a real calendar date (YYYY-MM-DD) for the expiry.';
    if (mxDateStatus(expiry).code === 'expired') return 'The renewed certificate is already expired.';
    if (p.expiry && expiry <= p.expiry) return 'The renewed certificate must expire later than the current one (' + p.expiry + ').';
    if (v02().products.some((x) => x.id !== p.id && x.org === p.org && x.cert && mxSame(x.cert, cert))) return 'This certificate number already belongs to another product.';
    return '';
  }
  function cfMasterCard() {
    const o = org(), d = v02(); if (!mxIsBuyer(o) || !mxMember(S.user, o) || !v04CanPrivate()) return '';
    const ings = d.ingredients.filter((i) => i.buyer === o), can = cfCanMaster(), rev = mxCan('cert.review').ok;
    const rows = ings.map((i) => { const p = mxKnownProduct(d.products.find((x) => x.id === i.source)), why = i.status === 'Verified' ? '' : cfVerifyBlock(i), reviewFirst = /Review the certificate/.test(why);
      return [`<span data-cf-ing="${esc(i.id)}"><b>${esc(i.name)}</b></span><div class="tiny">${esc(i.id)}</div>`, esc(mxSupplierName(p)) + (p?.privateTo ? ` <span class="pill">${V('Own record', '自社記録', 'Rekod sendiri')}</span>` : ''), esc(mxMakerOf(p) || '—'), esc(p?.cert || '—') + `<div class="tiny">${esc(p?.expiry || V('No expiry', '期限なし', 'Tiada tarikh luput'))} · v${esc(p?.version || 1)}</div>`, badge(i.status), i.status === 'Verified' ? '<span class="tiny">—</span>' : reviewFirst ? `<button class="btn small" onclick="S.mxCertFilter='all';mxSelectCert('PRD:${esc(i.source)}');v06Navigate('certificates')">${V('Review certificate', '証明書を確認', 'Semak sijil')}</button>` : `<button class="btn small" data-cf-verify="${esc(i.id)}" onclick="cfVerifyIngredient('${esc(i.id)}')" ${rev && !why ? '' : 'disabled'}>${V('Verify ingredient', '原材料を確認済みにする', 'Sahkan bahan')}</button>${why ? `<div class="tiny">${esc(L(why, why))}</div>` : ''}`]; });
    const own = mxProducts(o).filter((p) => p.privateTo === o), conn = mxProducts(o).filter((p) => !p.privateTo && (mxRouteVia(p.org, o) || mxRouteDirect(p.org, o)));
    return `<section id="cf-master">${v02Card(V('Ingredients, suppliers and products', '原材料・サプライヤー・製品', 'Bahan, pembekal dan produk'), `<p class="help">${V('You can keep a supplier as your own record without MERANTI Connect. Evidence you add yourself still needs a human review before it can be used.', 'MERANTI Connectを使わず、サプライヤーを自社の記録として管理できます。自社で追加した証拠も、利用前に人による確認が必要です。', 'Anda boleh menyimpan pembekal sebagai rekod sendiri tanpa MERANTI Connect. Bukti yang anda tambah masih perlu disemak oleh manusia sebelum digunakan.')}</p>`
      + (ings.length ? table([V('Ingredient', '原材料', 'Bahan'), V('Supplier', 'サプライヤー', 'Pembekal'), V('Manufacturer', '製造者', 'Pengilang'), V('Certificate', '証明書', 'Sijil'), V('Status', '状態', 'Status'), V('Next action', '次の操作', 'Tindakan seterusnya')], rows) : mxEmpty(V('No ingredients yet', '原材料はまだありません', 'Belum ada bahan'), V('Add the first supplier and ingredient below.', '下のフォームから最初のサプライヤーと原材料を追加してください。', 'Tambah pembekal dan bahan pertama di bawah.')))
      + (can ? `<details class="cf-form" ${ings.length ? '' : 'open'}><summary>${V('Add supplier and ingredient', 'サプライヤーと原材料を追加', 'Tambah pembekal dan bahan')}</summary><div class="grid g3">${field('cf-mat-supplier', V('Supplier name', 'サプライヤー名', 'Nama pembekal'))}${field('cf-mat-maker', V('Manufacturer (if different)', '製造者（異なる場合）', 'Pengilang (jika berbeza)'))}${field('cf-mat-name', V('Ingredient name', '原材料名', 'Nama bahan'))}${field('cf-mat-cert', V('Halal certificate number', 'ハラール証明書番号', 'Nombor sijil halal'))}${field('cf-mat-issuer', V('Issuer', '発行機関', 'Pengeluar sijil'))}${field('cf-mat-expiry', V('Expiry (YYYY-MM-DD)', '有効期限（YYYY-MM-DD）', 'Tarikh luput (YYYY-MM-DD)'), '', 'placeholder="2027-12-31"')}</div><button class="btn primary" id="cf-mat-add" onclick="cfAddMaterial()">${V('Add to my records', '自社の記録に追加', 'Tambah ke rekod saya')}</button></details>
      ${conn.length ? `<details class="cf-form"><summary>${V('Add ingredient from a connected supplier', '接続済みサプライヤーの原材料を追加', 'Tambah bahan daripada pembekal yang bersambung')}</summary><div class="grid g2"><div class="field"><label for="cf-con-product">${V('Supplier product', 'サプライヤー製品', 'Produk pembekal')}</label><select id="cf-con-product">${conn.map((p) => `<option value="${esc(p.id)}">${esc(p.name + ' · ' + mxSupplierName(p))}</option>`).join('')}</select></div>${field('cf-con-name', V('Your ingredient name (optional)', '自社での原材料名（任意）', 'Nama bahan anda (pilihan)'))}</div><button class="btn primary" onclick="cfAddConnected()">${V('Add ingredient', '原材料を追加', 'Tambah bahan')}</button></details>` : ''}
      <details class="cf-form" ${ings.length && !d.bom.some((b) => b.buyer === o) ? 'open' : ''}><summary>${V('Add product / BOM line', '製品・BOM行を追加', 'Tambah produk / baris BOM')}</summary><div class="grid g3">${field('cf-bom-sku', 'SKU')}${field('cf-bom-name', V('Product name (new SKU)', '製品名（新しいSKU）', 'Nama produk (SKU baharu)'))}<div class="field"><label for="cf-bom-ing">${V('Ingredient', '原材料', 'Bahan')}</label><select id="cf-bom-ing">${ings.map((i) => `<option value="${esc(i.id)}">${esc(i.name + ' · ' + i.id)}</option>`).join('')}</select></div></div><button class="btn primary" id="cf-bom-add" onclick="cfAddBom()" ${ings.length ? '' : 'disabled'}>${V('Add BOM line', 'BOM行を追加', 'Tambah baris BOM')}</button></details>` : `<p class="tiny">${V('Your role can view these records only.', 'この役割は閲覧のみです。', 'Peranan anda hanya boleh melihat rekod ini.')}</p>`)
      + (own.length && rev ? `<details class="cf-form"><summary>${V('Record a renewed certificate (own records)', '更新された証明書を記録（自社記録）', 'Rekod sijil yang diperbaharui (rekod sendiri)')}</summary>${own.length ? `<div class="field"><label for="cf-own-pid">${V('Certificate', '証明書', 'Sijil')}</label><select id="cf-own-pid">${own.map((p) => `<option value="${esc(p.id)}">${esc(p.name + ' · ' + (p.cert || '—') + ' · v' + p.version)}</option>`).join('')}</select></div>` : ''}<div class="grid g3">${field('cf-own-cert', V('New certificate number', '新しい証明書番号', 'Nombor sijil baharu'))}${field('cf-own-issuer', V('Issuer', '発行機関', 'Pengeluar sijil'))}${field('cf-own-expiry', V('New expiry (YYYY-MM-DD)', '新しい有効期限（YYYY-MM-DD）', 'Tarikh luput baharu (YYYY-MM-DD)'))}</div><button class="btn" onclick="cfRenewOwn(document.getElementById('cf-own-pid').value)">${V('Record as new version', '新しい版として記録', 'Rekod sebagai versi baharu')}</button></details>` : ''))}</section>`;
  }

  /* ================================================================ supplier side: products, renewed certificates, change notices (FIX-07) */
  function cfSupplierQa() { return v02Act(['Supplier QA'], mxSupplierOrgs()); }
  window.cfAddProduct = function () {
    if (!cfSupplierQa()) return false; const d = v02(), o = org(), f = { name: val('cf-sp-name'), cert: val('cf-sp-cert'), issuer: val('cf-sp-issuer'), expiry: val('cf-sp-expiry'), maker: val('cf-sp-maker') };
    if (!f.name || !f.cert || !f.issuer) return v02Fail('Enter the product name, certificate number and issuer.', 'Product');
    if (!mxValidDate(f.expiry)) return v02Fail('Enter a real calendar date (YYYY-MM-DD) for the expiry.', f.name);
    if (d.products.some((p) => p.org === o && (mxSame(p.name, f.name) || (p.cert && mxSame(p.cert, f.cert))))) return v02Fail('A product with this name or certificate number already exists.', f.name);
    const p = { id: mxUid('SP'), org: o, name: f.name, cert: f.cert, issuer: f.issuer, expiry: f.expiry, manufacturer: f.maker || orgName(o), version: 1, approved: false, createdBy: S.user, createdAt: v02Now() };
    d.products.push(p); v02Audit('PRODUCT_REGISTERED', p.id, f.name + ' · ' + f.cert); persist(); render(); return p.id;
  };
  window.cfRenewCert = function (pid) {
    if (!cfSupplierQa()) return false; const d = v02(), p = d.products.find((x) => x.id === pid); if (!p || p.org !== org()) return v02Fail('Only the owning supplier can upload a renewed certificate.', pid);
    const cert = val('cf-rc-cert'), issuer = val('cf-rc-issuer'), expiry = val('cf-rc-expiry'), bad = cfRenewCheck(p, cert, expiry); if (bad) return v02Fail(bad, pid);
    const sel = v02Req(), r = sel && sel.source === pid && sel.version === p.version && ['Requested', 'Supplier Responded', 'Extraction discrepancy', 'Evidence review', 'Source Approved', 'Grant Active', 'Grant Revoked'].includes(sel.status) ? sel : null;
    const x = mxReviseProduct(p, { cert, issuer: issuer || p.issuer, expiry }, r?.id || '', 'Renewed certificate');
    if (r) { d.grants.filter((g) => g.requestId === r.id).forEach((g) => { g.active = false; }); d.evidence = d.evidence.filter((e) => e.requestId !== r.id); r.fromVersion = x.oldVersion; r.version = p.version; r.status = 'Supplier Responded'; }
    v02Audit('CERT_RENEWED', r ? r.id : pid, p.name + ' v' + x.oldVersion + ' → v' + p.version + '; earlier version kept; ' + x.count + ' other request(s) need a new exchange'); persist(); render(); return true;
  };
  const CF_KINDS = { composition: ['Composition', '組成', 'Komposisi'], manufacturer: ['Manufacturer or site', '製造者・製造所', 'Pengilang atau tapak'] };
  window.cfSendNotice = function () {
    if (!cfSupplierQa()) return false; const d = v02(), o = org(), p = d.products.find((x) => x.id === val('cf-cn-product')), kind = val('cf-cn-kind'), next = val('cf-cn-new'), reason = val('cf-cn-reason'), eff = val('cf-cn-date');
    if (!p || p.org !== o) return v02Fail('Only the owning supplier can send a change notice.', val('cf-cn-product')); if (!CF_KINDS[kind]) return v02Fail('Choose what changes.', p.id);
    const old = kind === 'manufacturer' ? mxMakerOf(p) : p.composition || 'Not recorded'; if (!next || !reason) return v02Fail('Enter the new value and the reason for the change.', p.id); if (mxSame(next, old)) return v02Fail('The new value is the same as the current one.', p.id);
    if (eff && !mxValidDate(eff)) return v02Fail('Enter a real calendar date (YYYY-MM-DD) for the effective date.', p.id);
    const direct = d.relationships.filter((x) => x.from === o && x.active && mxIsBuyer(x.to)).map((x) => x.to), asked = d.requests.filter((r) => r.source === p.id).map((r) => r.buyer), to = [...new Set(direct.concat(asked))];
    if (!to.length) return v02Fail('No buyer has a relationship or a request for this product yet.', p.id);
    const x = mxReviseProduct(p, { [kind]: next }, '', 'Change notice: ' + reason);
    const n = { id: mxUid('CN'), from: o, product: p.id, name: p.name, kind, old, next, reason, effective: eff, fromVersion: x.oldVersion, toVersion: p.version, by: S.user, at: rsNow(), recipients: to.map((b) => ({ org: b, status: 'New' })) };
    d.changeNotices.unshift(n); v02Audit('CHANGE_NOTICE_SENT', n.id, p.name + ': ' + CF_KINDS[kind][0] + ' v' + n.fromVersion + ' → v' + n.toVersion + ' to ' + to.length + ' buyer(s)'); persist(); render(); return n.id;
  };
  function cfNoticeRows() { const o = org(); return (v02().changeNotices || []).filter((n) => n.recipients.some((r) => r.org === o)).map((n) => ({ n, r: n.recipients.find((r) => r.org === o) })); }
  window.cfAssessNotice = function (id, impacted) {
    const o = org(), c = mxCan('cert.review'); if (!c.ok || !mxIsBuyer(o)) return v02Fail(c.reason || 'Buyer organization required.', id);
    const d = v02(), n = (d.changeNotices || []).find((x) => x.id === id), r = n?.recipients.find((x) => x.org === o); if (!r) return v02Fail('Change notice not found in your organization.', id);
    if (r.status !== 'New') return v02Fail('This change notice was already assessed.', id);
    const reason = val('cf-cna-' + id); if (!reason) return v02Fail('Record the reason for your assessment.', id);
    const ings = d.ingredients.filter((i) => i.buyer === o && i.source === n.product).map((i) => i.id), bom = d.bom.filter((b) => b.buyer === o && ings.includes(b.ingredient)), skus = [...new Set(bom.map((b) => b.sku))], apps = d.applications.filter((a) => a.buyer === o && mxActiveApp(a) && (a.skus || []).some((k) => skus.includes(k)));
    Object.assign(r, { reason, by: S.user, role: role(), at: rsNow() });
    if (!impacted) { r.status = 'No impact'; v02Audit('CHANGE_NOTICE_NO_IMPACT', id, reason); persist(); render(); return true; }
    if (!ings.length) { r.status = 'New'; return v02Fail('None of your ingredients uses this product, so there is no impact to assess.', id); }
    const i = { id: v02Next('IMPACT'), origin: 'change-notice', notice: id, buyer: o, source: n.product, version: n.toVersion, area: CF_KINDS[n.kind][0], item: n.name, previous: n.old + ' (v' + n.fromVersion + ')', current: n.next + ' (v' + n.toVersion + ')', rule: 'Demo rule: supplier, BOM and facility changes go to impact assessment. Whether re-assessment or re-certification is needed is decided by halal experts (VALIDATION REQUIRED).', ingredients: ings, skus, apps: apps.map((a) => a.id), status: 'QA Review Pending', history: [{ at: rsNow(), by: S.user, event: 'CREATED' }], reason };
    d.impacts.push(i); r.status = 'Impact assessment'; r.impactId = i.id;
    for (const a of apps) { a.impactIds = [...new Set([...(a.impactIds || []), i.id])]; rsTouch(a, 'supplier change notice ' + id); rsLog(a, 'IMPACT_LINKED', i.id + ' from ' + id); }
    v02Audit('CHANGE_NOTICE_IMPACT', id, i.id + ': ' + ings.length + ' ingredient(s), ' + skus.length + ' SKU, ' + apps.length + ' application(s)'); persist(); render(); return i.id;
  };
  window.cfCapaDecision = function (id, need) {
    const i = v02().impacts.find((x) => x.id === id); if (!i || i.buyer !== org() || i.origin !== 'change-notice') return v02Fail('Impact assessment not found in your organization.', id);
    if (role() !== 'Halal Executive' || !mxMember(S.user, i.buyer)) return v02Fail('Only the Halal Executive decides whether a CAPA is needed.', id);
    if (i.status !== 'QA Verified') return v02Fail('Independent QA verification must come first.', id); if (i.capaDecision) return v02Fail('The CAPA decision was already recorded.', id);
    const reason = val('cf-cd-' + id); if (!reason) return v02Fail('Record the reason for the CAPA decision.', id);
    let capa = ''; if (need) { let k = (D.capas || []).length + 201; while (D.capas.some((c) => c.id === 'CAPA-' + k)) k++; capa = 'CAPA-' + k; D.capas.push({ id: capa, title: i.area + ' change: ' + i.item, ja: i.item + ' の変更（' + i.area + '）', severity: 'High', owner: mxOwnerFor(i.buyer), status: 'Open', deadline: '', evidence: '', source: i.id + ' · ' + i.notice, org: i.buyer, facility: '' }); }
    i.capaDecision = { need: !!need, reason, capa, by: S.user, at: rsNow() }; i.history.push({ at: rsNow(), by: S.user, event: need ? 'CAPA_OPENED ' + capa : 'CAPA_NOT_NEEDED' });
    v02Audit('CAPA_DECISION', id, (need ? capa + ' opened: ' : 'No CAPA: ') + reason); persist(); render(); return true;
  };
  function cfNoticesCard() {
    const rows = cfNoticeRows(), o = org(); if (!mxIsBuyer(o) || !mxMember(S.user, o) || !rows.length) return ''; const can = mxCan('cert.review').ok, d = v02();
    return `<section id="cf-notices">${v02Card(V('Supplier change notices', 'サプライヤーの変更通知', 'Notis perubahan pembekal'), rows.map(({ n, r }) => { const ings = d.ingredients.filter((i) => i.buyer === o && i.source === n.product), skus = [...new Set(d.bom.filter((b) => ings.some((i) => i.id === b.ingredient)).map((b) => b.sku))];
      return `<div class="card cf-notice" data-cf-notice="${esc(n.id)}"><div class="row between"><b>${esc(n.name)} · ${V(...CF_KINDS[n.kind])}</b>${badge(r.status)}</div><div class="mx-kv"><div><span>${V('From', '変更元', 'Daripada')}</span><b>${esc(orgName(n.from))}</b></div><div><span>${V('Before', '変更前', 'Sebelum')} (v${n.fromVersion})</span><b>${esc(n.old)}</b></div><div><span>${V('After', '変更後', 'Selepas')} (v${n.toVersion})</span><b>${esc(n.next)}</b></div><div><span>${V('Reason', '理由', 'Sebab')}</span><b>${esc(n.reason)}</b></div><div><span>${V('Effective', '適用日', 'Berkuat kuasa')}</span><b>${esc(n.effective || '—')}</b></div><div><span>${V('Affected in your records', '自社への影響', 'Terjejas dalam rekod anda')}</span><b>${ings.length} ${V('ingredients', '原材料', 'bahan')} · ${skus.length} SKU${skus.length ? ' (' + esc(skus.join(', ')) + ')' : ''}</b></div></div>`
        + (r.status === 'New' ? (can ? `<div class="field"><label for="cf-cna-${esc(n.id)}">${V('Reason for your assessment', '評価の理由', 'Sebab penilaian anda')}</label><input id="cf-cna-${esc(n.id)}"></div><div class="actions"><button class="btn primary" onclick="cfAssessNotice('${esc(n.id)}',true)" ${ings.length ? '' : 'disabled'}>${V('Start impact assessment', '影響評価を開始', 'Mulakan penilaian kesan')}</button><button class="btn" onclick="cfAssessNotice('${esc(n.id)}',false)">${V('Record “no impact”', '「影響なし」を記録', 'Rekod “tiada kesan”')}</button></div>` : `<p class="tiny">${V('Waiting for Quality Assurance or the Halal Executive.', 'QAまたはHalal Executiveの対応待ちです。', 'Menunggu Jaminan Kualiti atau Eksekutif Halal.')}</p>`) : `<p class="tiny">${esc(person(r.by)?.name || r.by)} · ${esc(r.at)} — ${esc(r.reason)}${r.impactId ? ` · <button class="mx-link" onclick="S.asImpactFocus='${esc(r.impactId)}';render();document.getElementById('as-ia-${esc(r.impactId)}')?.scrollIntoView({block:'center'})">${esc(r.impactId)}</button>` : ''}</p>`) + '</div>'; }).join(''))}</section>`;
  }
  const cfBoard = asImpactBoard;
  asImpactBoard = function () {
    const f = frag(cfBoard());
    for (const i of v02().impacts.filter((x) => x.buyer === org() && x.origin === 'change-notice')) {
      const box = f.querySelector('#as-ia-' + CSS.escape(i.id)); if (!box) continue; const cd = i.capaDecision;
      if (cd) { box.insertAdjacentHTML('beforeend', `<p class="tiny">${cd.need ? V('CAPA opened', 'CAPAを起票', 'CAPA dibuka') + ' ' + esc(cd.capa) : V('No CAPA needed', 'CAPA不要', 'CAPA tidak diperlukan')} — ${esc(cd.reason)} · ${esc(person(cd.by)?.name)} · ${esc(cd.at)}</p>`); continue; }
      if (i.status !== 'QA Verified') continue;
      box.querySelector('[onclick^="asImpactClose"]')?.remove();
      box.insertAdjacentHTML('beforeend', role() === 'Halal Executive' ? `<div class="field"><label for="cf-cd-${esc(i.id)}">${V('Does this change need a CAPA? Record the reason', 'この変更にCAPAは必要ですか？理由を記録', 'Adakah perubahan ini memerlukan CAPA? Rekod sebab')}</label><input id="cf-cd-${esc(i.id)}"></div><div class="actions"><button class="btn" onclick="cfCapaDecision('${esc(i.id)}',true)">${V('Open a CAPA', 'CAPAを起票', 'Buka CAPA')}</button><button class="btn" onclick="cfCapaDecision('${esc(i.id)}',false)">${V('No CAPA needed', 'CAPA不要', 'CAPA tidak diperlukan')}</button></div>` : '');
    }
    return html(f);
  };
  function cfSupplierCards() {
    const o = org(), d = v02(); if (!mxIsSupplier(o) || !mxMember(S.user, o)) return ''; const mine = d.products.filter((p) => p.org === o), can = role() === 'Supplier QA', sent = d.changeNotices.filter((n) => n.from === o), opt = mine.map((p) => `<option value="${esc(p.id)}" ${S.cfProd === p.id ? 'selected' : ''}>${esc(p.name + ' · v' + p.version)}</option>`).join('');
    const list = table([V('Product', '製品', 'Produk'), V('Certificate', '証明書', 'Sijil'), V('Expiry', '有効期限', 'Tarikh luput'), V('Version', '版', 'Versi'), V('Status', '状態', 'Status')], mine.map((p) => [`<b>${esc(p.name)}</b><div class="tiny">${esc(p.id)}</div>`, esc(p.cert || '—') + `<div class="tiny">${esc(p.issuer || '')}</div>`, esc(p.expiry || '—'), 'v' + esc(p.version) + (p.history?.length ? `<div class="tiny">${V('Earlier versions', '過去の版', 'Versi terdahulu')}: ${p.history.map((h) => 'v' + esc(h.version)).join(', ')}</div>` : ''), badge(p.approved ? 'Verified' : 'Needs review')]));
    return `<section id="cf-supplier">${v02Card(V('My products and certificates', '自社の製品と証明書', 'Produk dan sijil saya'), list + (can ? `<details class="cf-form" ${mine.length ? '' : 'open'}><summary>${V('Register a product', '製品を登録', 'Daftar produk')}</summary><div class="grid g3">${field('cf-sp-name', V('Product name', '製品名', 'Nama produk'))}${field('cf-sp-cert', V('Halal certificate number', 'ハラール証明書番号', 'Nombor sijil halal'))}${field('cf-sp-issuer', V('Issuer', '発行機関', 'Pengeluar sijil'))}${field('cf-sp-expiry', V('Expiry (YYYY-MM-DD)', '有効期限（YYYY-MM-DD）', 'Tarikh luput (YYYY-MM-DD)'))}${field('cf-sp-maker', V('Manufacturer (if different)', '製造者（異なる場合）', 'Pengilang (jika berbeza)'))}</div><button class="btn primary" onclick="cfAddProduct()">${V('Register product', '製品を登録', 'Daftar produk')}</button></details>${mine.length ? `<details class="cf-form"><summary>${V('Upload renewed certificate', '更新された証明書を登録', 'Muat naik sijil diperbaharui')}</summary>${cfRenewForm(`<div class="field"><label for="cf-rc-product">${V('Product', '製品', 'Produk')}</label><select id="cf-rc-product">${opt}</select></div>`, "document.getElementById('cf-rc-product').value")}</details>
      <details class="cf-form"><summary>${V('Send a change notice to buyers', '取引先へ変更を通知', 'Hantar notis perubahan kepada pembeli')}</summary><div class="grid g3"><div class="field"><label for="cf-cn-product">${V('Product', '製品', 'Produk')}</label><select id="cf-cn-product">${opt}</select></div><div class="field"><label for="cf-cn-kind">${V('What changes', '変更内容', 'Apa yang berubah')}</label><select id="cf-cn-kind">${Object.entries(CF_KINDS).map(([k, v]) => `<option value="${k}">${V(...v)}</option>`).join('')}</select></div>${field('cf-cn-new', V('New value', '変更後の内容', 'Nilai baharu'))}${field('cf-cn-reason', V('Reason', '理由', 'Sebab'))}${field('cf-cn-date', V('Effective date (YYYY-MM-DD)', '適用日（YYYY-MM-DD）', 'Tarikh kuat kuasa (YYYY-MM-DD)'))}</div><p class="tiny">${V('Sending creates a new product version. Buyers see the old and new value and decide their own impact; evidence must be exchanged again.', '送信すると製品の新しい版が作られます。取引先は変更前後を確認し、自社への影響を判断します。証拠は改めて共有が必要です。', 'Penghantaran mencipta versi produk baharu. Pembeli melihat nilai lama dan baharu serta menentukan kesan mereka sendiri; bukti perlu ditukar semula.')}</p><button class="btn primary" onclick="cfSendNotice()">${V('Send change notice', '変更通知を送信', 'Hantar notis perubahan')}</button></details>` : ''}` : `<p class="tiny">${V('Only Supplier QA can change products and certificates.', '製品・証明書の変更はSupplier QAのみ可能です。', 'Hanya QA Pembekal boleh mengubah produk dan sijil.')}</p>`)
      + (sent.length ? `<h3>${V('Change notices sent', '送信済みの変更通知', 'Notis perubahan dihantar')}</h3>${table([V('Product', '製品', 'Produk'), V('Change', '変更', 'Perubahan'), V('Buyers notified', '通知先', 'Pembeli dimaklumkan'), V('Sent', '送信日時', 'Dihantar')], sent.map((n) => [esc(n.name), esc(n.old) + ' → ' + esc(n.next), String(n.recipients.length), esc(n.at)]))}<p class="tiny">${V('A buyer’s internal assessment is private and is not shown here.', '取引先の社内評価は非公開のため、ここには表示しません。', 'Penilaian dalaman pembeli adalah sulit dan tidak dipaparkan di sini.')}</p>` : ''))}</section>`;
  }
  function cfRenewForm(before, pidExpr) { return `${before}<div class="grid g3">${field('cf-rc-cert', V('New certificate number', '新しい証明書番号', 'Nombor sijil baharu'))}${field('cf-rc-issuer', V('Issuer', '発行機関', 'Pengeluar sijil'))}${field('cf-rc-expiry', V('New expiry (YYYY-MM-DD)', '新しい有効期限（YYYY-MM-DD）', 'Tarikh luput baharu (YYYY-MM-DD)'))}</div><p class="tiny">${V('The earlier version stays in the history. The new version must be reviewed, granted and delivered before a buyer can use it.', '以前の版は履歴に残ります。新しい版は、確認・共有許可・配信の後に取引先が利用できます。', 'Versi terdahulu kekal dalam sejarah. Versi baharu mesti disemak, diberi kebenaran dan dihantar sebelum pembeli boleh menggunakannya.')}</p><button class="btn primary" onclick="cfRenewCert(${pidExpr})">${V('Save as new version', '新しい版として保存', 'Simpan sebagai versi baharu')}</button>`; }
  const cfRecords = v04RecordsView;
  v04RecordsView = function () { return cfMasterCard() + cfSupplierCards() + cfRecords(); };
  const cfEvidence = v02EvidenceView;
  v02EvidenceView = function () {
    const r = v02Req(), p = r && v02().products.find((x) => x.id === r.source), h = cfEvidence();
    if (!p || p.org !== org() || role() !== 'Supplier QA' || !['Requested', 'Supplier Responded', 'Extraction discrepancy', 'Evidence review', 'Source Approved', 'Grant Active', 'Grant Revoked'].includes(r.status)) return h;
    const need = r.purpose === 'renewal' || ['expired', 'soon', 'invalid', 'unknown'].includes(mxDateStatus(p.expiry).code);
    return (r.returned && r.status === 'Supplier Responded' ? `<div class="notice" role="status"><b>${V('Returned by the buyer', '取引先から差し戻し', 'Dipulangkan oleh pembeli')}</b>: ${esc(r.returned.reason)}</div>` : '') + (need && r.fromVersion == null ? v02Card(V('Upload renewed certificate', '更新された証明書を登録', 'Muat naik sijil diperbaharui'), `<p class="help">${esc(p.name)} · ${esc(p.cert || '—')} · ${esc(p.expiry || '—')} · v${esc(p.version)}</p>` + cfRenewForm('', "'" + esc(p.id) + "'")) : '') + h;
  };

  /* ================================================================ Connect requests (FIX-04, FIX-07, FIX-12) */
  window.cfRequest = function (pid, appId, reason) {
    const c = mxCan('request.create'); if (!c.ok) return v02Fail(c.reason, pid); const d = v02(), p = d.products.find((x) => x.id === pid); if (!p || (p.privateTo && p.privateTo !== org())) return v02Fail('Supplier product not found.', pid);
    if (p.privateTo) return v02Fail('This supplier is only a record in your workspace. Record the renewed certificate yourself, or invite the supplier to MERANTI Connect.', pid);
    const a = appId && rsApp(appId), open = mxActiveRequest(pid);
    if (open) { if (a && a.buyer === org() && rsCanPrepare(a) && !(open.appIds || []).includes(a.id)) { open.appIds = [...(open.appIds || []), a.id]; rsLog(a, 'EVIDENCE_REQUEST_LINKED', open.id + ' (existing request reused)'); persist(); } if (v03VisibleRequest(open)) d.selectedRequest = open.id; return v06Navigate('request'); }
    S.mxPrefill = { product: pid, app: a && a.buyer === org() ? a.id : '', reason: reason || 'evidence' }; d.selectedRequest = ''; v06Navigate('request'); focusSoon('#cf-req-form'); return true;
  };
  window.cfReturnDelivery = function () {
    if (!v02Act(['Halal Executive', 'Quality Assurance'], mxBuyerOrgs())) return false; const d = v02(), r = v02Req(); if (!r || r.buyer !== org()) return v02Fail('Current Buyer must have a delivered request.', r?.id || 'Request');
    const del = d.deliveries.find((x) => x.requestId === r.id && x.status === 'Pending Receipt' && !x.superseded && x.version === r.version); if (!del || !['Delivered', 'Mapping Review Required'].includes(r.status)) return v02Fail('Only evidence that was delivered and not yet accepted can be returned.', r.id);
    const reason = val('cf-ret-reason'); if (reason.length < 3) return v02Fail('Write the reason, so the supplier knows what to correct.', r.id);
    del.status = 'Returned'; del.superseded = true; del.returned = { by: S.user, at: rsNow(), reason }; d.grants.filter((g) => g.requestId === r.id).forEach((g) => { g.active = false; }); d.evidence.filter((e) => e.requestId === r.id).forEach((e) => { e.approved = false; e.status = 'Returned by buyer'; });
    r.status = 'Supplier Responded'; r.mappingChecked = false; r.returned = { reason, at: rsNow() }; v02Audit('BUYER_RETURNED', r.id, reason); persist(); render(); return true;
  };
  const cfImpactView = v02ImpactView;
  v02ImpactView = function () {
    const r = v02Req(), o = org(), h = cfImpactView(); if (!r || r.buyer !== o || !isHeQa() || !v02().deliveries.some((x) => x.requestId === r.id && x.status === 'Pending Receipt' && !x.superseded)) return h;
    const p = v02().products.find((x) => x.id === r.source), prev = p?.history?.[p.history.length - 1];
    return v02Card(V('Check the delivered evidence', '届いた証拠を確認', 'Semak bukti yang dihantar'), `<div class="mx-kv">${[[V('Certificate number', '証明書番号', 'Nombor sijil'), p.cert, prev?.cert], [V('Issuer', '発行機関', 'Pengeluar sijil'), p.issuer, prev?.issuer], [V('Expiry', '有効期限', 'Tarikh luput'), p.expiry, prev?.expiry], [V('Version', '版', 'Versi'), 'v' + p.version, prev ? 'v' + prev.version : '']].map(([k, a, b]) => `<div><span>${k}</span><b>${esc(a || '—')}</b>${b && b !== a ? `<div class="tiny">${V('Before', '変更前', 'Sebelum')}: ${esc(b)}</div>` : ''}</div>`).join('')}</div><p class="tiny">${V('Receiving a document is not acceptance. Validate the mapping and acknowledge it below, or return it with a reason.', '書類の到着は受け入れではありません。下で紐付けを確認して受領するか、理由を付けて差し戻してください。', 'Menerima dokumen bukan penerimaan. Sahkan pemetaan dan akui di bawah, atau pulangkan dengan sebab.')}</p><details class="cf-form"><summary>${V('Return to supplier', 'サプライヤーに差し戻す', 'Pulangkan kepada pembekal')}</summary><div class="field"><label for="cf-ret-reason">${V('What must be corrected?', '修正が必要な内容', 'Apa yang perlu dibetulkan?')}</label><input id="cf-ret-reason"></div><button class="btn" onclick="cfReturnDelivery()">${V('Return with this reason', 'この理由で差し戻す', 'Pulangkan dengan sebab ini')}</button></details>`) + h;
  };
  window.cfLinkEvidence = function (rid) {
    const r = v02().requests.find((x) => x.id === rid); if (!r || r.buyer !== org()) return v02Fail('Request not visible to the acting organization.', rid);
    for (const id of r.appIds || []) { const a = rsApp(id); if (a && a.buyer === org() && !(a.docs || []).includes('PRD:' + r.source)) rsLink(id, 'doc', 'PRD:' + r.source, true); } cfBackToApp(rid);
  };
  window.cfBackToApp = function (rid) { const r = v02().requests.find((x) => x.id === rid), a = r && rsApp((r.appIds || [])[0]); if (!a || a.buyer !== org()) return v02Fail('Application not found in your organization.', rid); S.rsApp = a.id; S.rsTab = 'evidence'; v06Navigate('apps'); focusSoon('[data-ev-key="PRD:' + r.source + '"]'); };
  const cfReqDetail = mxRequestDetail;
  mxRequestDetail = function () {
    const h = cfReqDetail(), r = v02Req(); if (!h || !r) return h; const f = frag(h), kv = f.querySelector('.mx-kv'); let extra = '';
    if (r.note && kv) kv.insertAdjacentHTML('beforeend', `<div><span>${V('Message', 'メッセージ', 'Mesej')}</span><b>${esc(r.note)}</b></div>`);
    if (r.buyer === org() && (r.appIds || []).length) { const closed = r.status === 'Closed', un = r.appIds.filter((id) => rsApp(id) && !(rsApp(id).docs || []).includes('PRD:' + r.source));
      extra = `<div class="notice cf-forapp" role="note">${V('Requested for application', '対象の申請', 'Diminta untuk permohonan')} <b>${esc(r.appIds.join(', '))}</b> ${closed && un.length ? `<button class="btn primary small" onclick="cfLinkEvidence('${esc(r.id)}')">${V('Link this evidence and return', '証拠を紐付けて戻る', 'Pautkan bukti ini dan kembali')}</button>` : `<button class="btn small" onclick="cfBackToApp('${esc(r.id)}')">← ${V('Return to application', '申請に戻る', 'Kembali ke permohonan')}</button>`}</div>`; }
    if (extra) (f.querySelector('.cx-position') || f.querySelector('.mx-current') || f.firstElementChild).insertAdjacentHTML('beforebegin', extra);
    return html(f);
  };
  window.cfPick = function (pid) { S.cfReqProd = pid; if (S.mxPrefill && S.mxPrefill.product !== pid) S.mxPrefill = { ...S.mxPrefill, product: pid }; render(); document.getElementById('v02-product')?.focus(); };
  v02RequestView = function () {
    const d = v02(), o = org(), buyer = mxIsBuyer(o), can = buyer && mxCan('request.create').ok, all = v03VisibleRequestList(), f = MX_REQ_FILTERS[S.cfReq] ? S.cfReq : 'all', rows = f === 'all' ? all : mxRequestRows(f);
    const chips = `<div class="cx-hdi-bar" role="group" aria-label="${V('Filter requests', '依頼の絞り込み', 'Tapis permintaan')}">${[['all', V('All', 'すべて', 'Semua'), all.length]].concat(Object.entries(MX_REQ_FILTERS).map(([k, v]) => [k, L(v[0], v[1]), mxRequestRows(k).length])).map(([k, t, n]) => `<button class="btn small ${k === f ? 'active' : ''}" data-cf-req="${k}" aria-pressed="${k === f}" onclick="S.cfReq='${k}';render()">${t} <span class="e2-tag">${n}</span></button>`).join('')}</div>`;
    const list = v02Card(V('Requests', '依頼一覧', 'Permintaan') + ` <span class="e2-tag" data-cf-reqcount>${rows.length}</span>`, chips + (rows.length ? `<div class="cf-reqlist">${table([V('Request', '依頼', 'Permintaan'), V('Document', '書類', 'Dokumen'), V('Buyer', '依頼元', 'Pembeli'), V('Route', '経路', 'Laluan'), V('Status', '状態', 'Status'), ''], rows.map((r) => [`<b>${esc(r.id)}</b>${r.buyer === o && (r.appIds || []).length ? `<div class="tiny">${esc(r.appIds.join(', '))}</div>` : ''}`, esc(d.products.find((p) => p.id === r.source)?.name || r.source) + ` <span class="tiny">v${esc(r.version)}</span>`, esc(orgName(r.buyer)), esc(r.via ? orgName(r.via) : V('Direct', '直接', 'Terus')), badge(r.status), v02Button('Select', '選択', `v02SelectRequest('${esc(r.id)}')`)]))}</div>` : `<p class="tiny">${V('No requests here.', '該当する依頼はありません。', 'Tiada permintaan di sini.')}</p>`));
    if (!buyer && !['supplier', 'distributor'].includes(mxOrgKind(o))) { return cfReqBase(can, d, o) + list; }
    return (buyer ? cfReqBase(can, d, o) : '') + list;
  };
  function cfReqBase(can, d, o) {
    const products = mxProducts().filter((p) => !p.privateTo), pre = S.mxPrefill, pid = pre?.product || (products.some((p) => p.id === S.cfReqProd) ? S.cfReqProd : products[0]?.id), p = mxKnownProduct(products.find((x) => x.id === pid)), via = p ? mxRouteVia(p.org, o) : '', direct = p ? mxRouteDirect(p.org, o) : false, open = pid && mxActiveRequest(pid), a = pre?.app && rsApp(pre.app);
    return `<section id="cf-req-form" tabindex="-1">${v02Card(V('Request evidence from a supplier', 'サプライヤーに資料を依頼', 'Minta bukti daripada pembekal'), `<div class="e2-field"><div><label for="v02-product">${V('Supplier product', 'サプライヤー製品', 'Produk pembekal')}</label><select id="v02-product" onchange="cfPick(this.value)">${products.map((x) => `<option value="${esc(x.id)}" ${x.id === pid ? 'selected' : ''}>${esc(x.id + ' · ' + x.name)}</option>`).join('')}</select></div><div><label for="v02-path">${V('Delivery route', '共有経路', 'Laluan penghantaran')}</label><select id="v02-path"><option value="indirect" ${direct && !via ? '' : 'selected'}>${V('Through a distributor', 'ディストリビューター経由', 'Melalui pengedar')}${via ? ': ' + esc(orgName(via)) : ''}</option><option value="direct" ${direct && (!via || pre) ? 'selected' : ''}>${V('Directly from the supplier', 'サプライヤーから直接', 'Terus daripada pembekal')}</option></select></div></div>
      ${p ? `<div class="mx-kv cf-preview" aria-label="${V('Request preview', '依頼の内容', 'Pratonton permintaan')}"><div><span>${V('Supplier', 'サプライヤー', 'Pembekal')}</span><b>${esc(mxSupplierName(p))}</b></div><div><span>${V('Current certificate', '現在の証明書', 'Sijil semasa')}</span><b>${esc(p.cert || '—')} · ${esc(p.expiry || '—')}</b></div><div><span>${V('Purpose', '目的', 'Tujuan')}</span><b>${pre?.reason === 'renewal' ? V('Renewed certificate', '更新された証明書', 'Sijil diperbaharui') : V('Halal evidence', 'ハラール証拠', 'Bukti halal')}</b></div>${a && a.buyer === o ? `<div><span>${V('For application', '対象の申請', 'Untuk permohonan')}</span><b>${esc(a.id)} · ${esc(a.name)}</b></div>` : ''}</div>` : ''}
      ${pre?.reason === 'renewal' && !open ? `<p class="notice">${L('Renewal request: the certificate context is pre-selected. Check it and create the request.', '更新依頼：証明書の情報を選択済みです。確認して依頼を作成してください。')}</p>` : ''}${open ? `<p class="notice" data-cf-dup>${V('An open request for this version already exists', 'この版への未完了の依頼があります', 'Permintaan terbuka untuk versi ini sudah wujud')}: <b>${esc(open.id)}</b> · ${esc(L(open.status, open.status))}. ${v03VisibleRequest(open) ? `<button class="btn small" onclick="v02SelectRequest('${esc(open.id)}')">${V('Open existing request', '既存の依頼を開く', 'Buka permintaan sedia ada')}</button>` : ''}</p>` : !via && !direct ? `<p class="notice">${V('No active relationship reaches this supplier. You can keep the supplier as your own record in Ingredients & products instead.', 'このサプライヤーとの有効な取引関係がありません。代わりに「原材料・製品」で自社の記録として管理できます。', 'Tiada hubungan aktif dengan pembekal ini. Anda boleh menyimpan pembekal sebagai rekod sendiri dalam Bahan & produk.')}</p>` : ''}
      <div class="field"><label for="v02-note">${V('Message to the supplier (optional)', 'サプライヤーへのメッセージ（任意）', 'Mesej kepada pembekal (pilihan)')}</label><input id="v02-note" maxlength="300"></div>
      ${v02Button('Create Buyer Request', 'Buyer資料要求を作成', 'v02CreateRequest()', can, true)} ${a && a.buyer === o ? `<button class="btn" onclick="S.mxPrefill=null;S.rsApp='${esc(a.id)}';S.rsTab='evidence';v06Navigate('apps')">← ${V('Return to application', '申請に戻る', 'Kembali ke permohonan')}</button>` : ''}${mxCan('request.create').ok ? '' : `<p class="tiny cr-disabled-reason" data-cr-reason="request.create">${L('Only a Halal Executive or Procurement member of this buyer can create a request', 'このBuyerのハラール責任者または調達担当のみ依頼を作成できます')}. ${L('Your role', 'あなたのロール')}: ${esc(roleLabel(me()))}.</p>`}`)}</section>`;
  }

  /* ================================================================ Audit & CAPA (FIX-12, reachable lifecycle) */
  function cfOpenItems() {
    const o = org(); if (!mxIsBuyer(o) || !mxMember(S.user, o)) return ''; const list = mxOpenCapa(o);
    return `<section id="cf-open-capa">${v02Card(V('Open CAPA and impact reviews', '未完了のCAPA・影響確認', 'CAPA dan semakan kesan terbuka') + ` <span class="e2-tag" data-cf-capacount>${list.length}</span>`, list.length ? `<ul class="cf-list">${list.map((c) => `<li data-cf-open="${esc(c.id)}"><div><b>${esc(c.id)}</b> ${esc(c.title)}<div class="tiny">${c.kind === 'capa' ? 'CAPA' : V('Impact review', '影響確認', 'Semakan kesan')}${c.owner ? ' · ' + esc(person(c.owner)?.name || c.owner) : ''}</div></div>${badge(c.status)}<button class="btn small" aria-label="${L('Open', '開く')} ${esc(c.id)}" onclick="${c.kind === 'capa' ? `editCapa('${esc(c.id)}')` : c.request ? `v02SelectRequest('${esc(c.request)}');v06Navigate('review')` : `S.asImpactFocus='${esc(c.id)}';render();document.getElementById('as-ia-${esc(c.id)}')?.scrollIntoView({block:'center'})`}">${L('Open', '開く')}</button></li>`).join('')}</ul>` : `<p class="tiny">${V('Nothing is open.', '未完了の項目はありません。', 'Tiada item terbuka.')}</p>`)}</section>`;
  }
  const cfModal = modal;
  modal = function () {
    const m = S.modal; if (typeof m !== 'string' || !m.startsWith('capa:')) return cfModal();
    const c = (D.capas || []).find((x) => x.id === m.slice(5)), base = cfModal(); if (!c || (c.org || 'BUY-A') !== org()) return base;
    const f = frag(base), ta = f.querySelector('#capa-evidence'); if (!ta) return base; const box = ta.closest('.field'), r = role(), wr = isHeQa() && c.status !== 'Closed', st = c.status === 'Closed' ? 4 : c.verifiedBy ? 3 : c.rootCause && c.actionPlan ? 2 : 1, dis = wr ? '' : 'disabled';
    const steps = [V('Root cause and plan', '原因と計画', 'Punca dan pelan'), V('Evidence and QA verification', '証拠とQA確認', 'Bukti dan pengesahan QA'), V('Halal Executive closure', 'HEクローズ', 'Penutupan Eksekutif Halal')];
    const area = (id, label, v) => `<div class="field"><label for="${id}-${esc(c.id)}">${label}</label><textarea id="${id}-${esc(c.id)}" rows="2" ${dis}>${esc(v || '')}</textarea></div>`;
    const el = frag(`<div class="cf-capa"><ol class="mx-timeline">${steps.map((s, i) => `<li class="${i + 1 < st ? 'done' : i + 1 === st ? 'current' : ''}">${s}</li>`).join('')}</ol>${area('root', V('Root cause', '根本原因', 'Punca'), c.rootCause)}${area('plan', V('Corrective action plan', '是正計画', 'Pelan tindakan pembetulan'), c.actionPlan)}${area('ev', V('Evidence reference', '証拠', 'Rujukan bukti'), c.evidence)}${area('effect', V('Effectiveness check', '有効性の確認', 'Semakan keberkesanan'), c.effectiveness)}${c.verifiedBy ? `<p class="tiny">${V('Verified by QA', 'QA確認者', 'Disahkan oleh QA')}: ${esc(c.verifiedBy)}</p>` : ''}<div class="actions"><button class="btn" onclick="saveCapa08('${esc(c.id)}')" ${dis}>${V('Save investigation', '調査内容を保存', 'Simpan siasatan')}</button><button class="btn" onclick="verifyCapa08('${esc(c.id)}')" ${wr && r === 'Quality Assurance' ? '' : 'disabled'}>${V('Verify effectiveness (QA)', '有効性を確認（QA）', 'Sahkan keberkesanan (QA)')}</button><button class="btn primary" onclick="closeCapa08('${esc(c.id)}')" ${wr && r === 'Halal Executive' && c.verifiedBy ? '' : 'disabled'}>${V('Approve closure (HE)', 'クローズを承認（HE）', 'Luluskan penutupan (HE)')}</button><button class="btn" onclick="closeModal()">${V('Close window', '閉じる', 'Tutup tetingkap')}</button></div><p class="tiny">${V('Quality Assurance verifies and the Halal Executive closes. The same person cannot do both.', 'QAが確認し、Halal Executiveがクローズします。同じ人が両方を行うことはできません。', 'Jaminan Kualiti mengesahkan dan Eksekutif Halal menutup. Orang yang sama tidak boleh melakukan kedua-duanya.')}</p></div>`);
    let n = box; while (n) { const x = n.nextElementSibling; n.remove(); n = x; } const host = f.querySelector('h2')?.parentElement || f; host.appendChild(el); return html(f);
  };

  /* ================================================================ Renewals (FIX-05, FIX-13) */
  function cfRenewalCandidates(o = org()) {
    if (!mxIsBuyer(o) || !mxMember(S.user, o)) return []; const d = v02(), st = typeof asStore === 'function' ? asStore() : { sessions: [] };
    return asRenewBases(o).filter((a) => !d.applications.some((x) => x.buyer === o && x.type === 'Renewal' && x.parent === a.id && asIsBaseline(x))).map((a) => { const c = (d.ecerts || []).filter((x) => x.app === a.id).at(-1), exp = a.renewalExpiry?.value || c?.expiry || '', draft = d.applications.find((x) => x.buyer === o && x.id !== a.id && x.type === 'Renewal' && x.parent === a.id && mxActiveApp(x)), s = st.sessions.find((x) => x.org === o && x.kind === 'renew' && x.status === 'In progress' && x.data.baseId === a.id && !x.data.appId); return { app: a, cert: c, expiry: exp, date: mxDateStatus(exp), draft, session: s }; });
  }
  window.cfRenewalCandidates = cfRenewalCandidates;
  // The expiry of a filed or historical application is never guessed. A person records it from the certificate.
  window.cfSetExpiry = function (id) {
    const a = rsApp(id), c = mxCan('cert.review'); if (!a || a.buyer !== org() || !asIsBaseline(a)) return v02Fail('Choose a filed or imported historical application of your organization.', id); if (!c.ok) return v02Fail(c.reason, id);
    const v = val('cf-exp-' + id); if (!mxValidDate(v)) return v02Fail('Enter a real calendar date (YYYY-MM-DD) for the expiry.', id);
    (a.renewalExpiryLog = a.renewalExpiryLog || []).push(a.renewalExpiry || null); a.renewalExpiry = { value: v, by: S.user, at: rsNow() }; rsLog(a, 'EXPIRY_RECORDED', v + ' as stated on the certificate (entered by a person, not verified with an authority)'); persist(); render(); return true;
  };
  const cfRenewals = v05Renewals;
  v05Renewals = function () {
    const o = org(); if (!mxIsBuyer(o)) return cfRenewals(); const list = cfRenewalCandidates(), can = asAvailable() && asPrep(), due = mxCertRows(o).filter((r) => ['expired', 'soon', 'invalid'].includes(r.date.code));
    return `<section id="cf-renewals">${v02Card(V('Applications you can renew', '更新できる申請', 'Permohonan yang boleh diperbaharui') + ` <span class="e2-tag">${list.length}</span>`, `<p class="help">${V('Only filed applications and imported historical records are renewal bases. An expiring supplier certificate is a separate task, listed below.', '更新の基準になるのは、提出済みの申請と取り込んだ過去記録だけです。サプライヤー証明書の期限切れは別の作業として下に表示します。', 'Hanya permohonan yang difailkan dan rekod sejarah yang diimport menjadi asas pembaharuan. Sijil pembekal yang hampir luput ialah tugas berasingan di bawah.')}</p>` + (list.length ? table([V('Application', '申請', 'Permohonan'), V('Scheme', 'スキーム', 'Skim'), V('Certificate expiry', '証明書の期限', 'Tarikh luput sijil'), V('Renewal', '更新', 'Pembaharuan'), ''], list.map((x) => [`<b>${esc(x.app.id)}</b><div class="tiny">${esc(x.app.name)}</div>`, esc(rsSchemeName(x.app.scheme)), x.expiry ? esc(x.expiry) + ' ' + mxChip(...MX_DATE[x.date.code]) : `<span class="tiny">${V('Not recorded', '記録なし', 'Tidak direkodkan')}</span>${mxCan('cert.review').ok ? `<div class="cf-inline"><input id="cf-exp-${esc(x.app.id)}" placeholder="YYYY-MM-DD" aria-label="${V('Certificate expiry of', '証明書の期限：', 'Tarikh luput sijil')} ${esc(x.app.id)}"><button class="btn small" onclick="cfSetExpiry('${esc(x.app.id)}')">${V('Record', '記録', 'Rekod')}</button></div>` : ''}`, x.draft ? `${esc(x.draft.id)} · ${esc(L(x.draft.internalStage, x.draft.internalStage))}` : x.session ? V('In progress', '進行中', 'Sedang berjalan') : V('Not started', '未開始', 'Belum bermula'),
      x.draft ? `<button class="btn small" onclick="S.rsApp='${esc(x.draft.id)}';S.rsTab='overview';v06Navigate('apps')">${V('Open renewal', '更新申請を開く', 'Buka pembaharuan')}</button>` : `<button class="btn primary small" data-cf-renew="${esc(x.app.id)}" onclick="cfAssist('renew','${esc(x.app.id)}','renewals')" ${can ? '' : 'disabled'}>${x.session ? V('Resume renewal', '更新を再開', 'Sambung pembaharuan') : V('Renew', '更新する', 'Perbaharui')}</button>${can ? '' : `<div class="tiny">${V('Your role can view only.', 'この役割は閲覧のみです。', 'Peranan anda hanya boleh melihat.')}</div>`}`])) : mxEmpty(V('No application to renew yet', '更新できる申請はまだありません', 'Belum ada permohonan untuk diperbaharui'), V('Import a past application or file one first.', '過去の申請を取り込むか、先に申請を提出してください。', 'Import permohonan lepas atau failkan satu dahulu.'), asAvailable() ? "v06Navigate('assistant')" : '', asAvailable() ? L('MERANTI Assistant', 'MERANTIアシスタント') : '')))
      + v02Card(V('Supplier certificates to renew', '更新が必要なサプライヤー証明書', 'Sijil pembekal untuk diperbaharui') + ` <span class="e2-tag">${due.length}</span>`, due.length ? table([V('Document', '書類', 'Dokumen'), V('Expiry', '有効期限', 'Tarikh luput'), V('Next action', '次の操作', 'Tindakan seterusnya')], due.map((r) => { const n = mxCertNext(r); return [`<b>${esc(r.name)}</b><div class="tiny">${esc(r.supplier)}</div>`, esc(r.expiry || '—') + ' ' + mxChip(...MX_DATE[r.date.code]), n ? `<button class="btn small" onclick="${n.go}">${esc(n.label)}</button>` : '—']; })) : `<p class="tiny">${V('No supplier certificate is expired or expiring soon.', '期限切れ・期限間近のサプライヤー証明書はありません。', 'Tiada sijil pembekal yang tamat atau hampir tamat tempoh.')}</p>`)}</section>` + cfRenewals();
  };

  /* ================================================================ FIX-01 / FIX-19 contextual Assistant */
  // ctx = {tab, app, rsTab, field, label}. Stored on the session (canonical store) so it survives a reload.
  const CF_BACK = { apps: ['Applications', '申請管理', 'Permohonan'], renewals: ['Renewals', '更新管理', 'Pembaharuan'], certificates: ['Documents & certificates', '書類・証明書', 'Dokumen & sijil'], integrations: ['External integrations', '外部連携', 'Integrasi luaran'], home: ['My dashboard', 'マイダッシュボード', 'Papan pemuka saya'], work: ['Shared tasks & approvals', '共有タスク・承認', 'Tugasan & kelulusan'] };
  function cfCtx(tab, appId) { return { tab: CF_BACK[tab] ? tab : 'apps', app: appId || '', rsTab: tab === 'apps' ? S.rsTab || 'overview' : '', field: tab === 'apps' ? document.activeElement?.id || '' : '', by: S.user, at: rsNow() }; }
  window.cfAssist = function (kind, appId, from) {
    // A second click finds the workflow that the first one opened (see the session lookup below), so nothing is duplicated.
    if (!asAvailable()) return asDeny('MERANTI Assistant is available to members of a manufacturer (buyer) organization.', appId); if (!asPrep()) return asDeny('Your role cannot prepare applications.', appId);
    const a = appId ? rsApp(appId) : null; if (appId && (!a || a.buyer !== asOrg())) { v02Audit('ASSISTANT_CROSS_ORG_DENIED', String(appId), 'Assistant refused an application outside the active organization', false); return asDeny('Choose an application of your organization.', appId); }
    const ctx = cfCtx(from || 'apps', appId), mine = (s) => s.org === asOrg() && s.kind === kind && s.status === 'In progress';
    let s = asStore().sessions.find((x) => mine(x) && (appId ? x.data.appId === appId || x.data.baseId === appId : x.ctx && x.ctx.tab === ctx.tab && !x.data.appId && x.step === 1));
    if (!s) {
      if (kind === 'renew') { if (!asIsBaseline(a)) return asDeny('Choose a filed or imported historical application of your organization.', appId); asRenewFrom(appId); s = asSession(S.as?.sid); }
      else if (kind === 'connector') { cnStart(appId); s = asSession(S.as?.sid); }
      else if (kind === 'apply' && a) { if (!mxActiveApp(a)) return asDeny('This application is already filed or historical.', appId); s = asNew('apply', { appId: a.id, facility: a.facility, scheme: a.scheme, name: a.name, skus: [...(a.skus || [])], docs: [...(a.docs || [])], mapReview: {} }); s.step = 4; asLog(s, 'OPENED_FROM_APPLICATION', a.id + ' · existing application used, no copy created'); }
      else { asStart(kind); s = asSession(S.as?.sid); }
    }
    if (!s || s.kind !== kind) return false; s.ctx = ctx; persist(); asOpen(kind, s.id); return s.id;
  };
  window.cfAssistReturn = function (sid) {
    const s = asSession(sid), c = s?.ctx; if (!s || !c) return asDeny('Workflow not found in your organization.', sid);
    const target = rsApp(s.data.appId || c.app); if ((s.data.appId || c.app) && (!target || target.buyer !== org())) return asDeny('The application is no longer available in your organization.', sid);
    if (c.tab !== 'apps' && !v06AllowedTab(c.tab)) return v06Navigate('home');
    if (c.tab === 'apps' && target) { S.rsApp = target.id; S.rsTab = target.id === c.app ? c.rsTab || 'overview' : 'overview'; v06Navigate('apps'); if (c.field && target.id === c.app) focusSoon('#' + CSS.escape(c.field)); else focusSoon('.rs-body'); return true; }
    v06Navigate(c.tab); return true;
  };
  function cfReturnBanner() {
    const s = S.as?.sid && asSession(S.as.sid), c = s && s.ctx; if (!c) return ''; const id = s.data.appId || c.app;
    return `<nav class="notice cf-return" aria-label="${V('Return', '戻る', 'Kembali')}">${V('Opened from', '開いた場所', 'Dibuka dari')}: <b>${V(...CF_BACK[c.tab])}${id ? ' · ' + esc(id) : ''}</b> <button class="btn small" data-cf-return onclick="cfAssistReturn('${esc(s.id)}')">← ${V('Return', '戻る', 'Kembali')}${c.tab === 'apps' && id ? ' ' + esc(id) : ''}</button></nav>`;
  }
  const cfAsView = asView; asView = function () { return cfReturnBanner() + cfAsView(); };
  function cfAssistActions(a) {
    if (a.buyer !== org() || !mxIsBuyer(a.buyer) || !asAvailable()) return ''; const prep = asPrep(), acts = [], ses = asStore().sessions.filter((s) => s.org === a.buyer && s.status === 'In progress' && (s.data.appId === a.id || s.data.baseId === a.id));
    const b = (kind, en, ja, ms, primary) => { const run = ses.find((s) => s.kind === kind); return `<button class="btn small ${primary ? 'primary' : ''}" data-cf-assist="${kind}" onclick="cfAssist('${kind}','${esc(a.id)}','apps')">${run ? V('Resume: ', '再開: ', 'Sambung: ') : ''}${V(en, ja, ms)}</button>`; };
    if (asIsBaseline(a)) acts.push(b('renew', 'Renew this application', 'この申請を更新する', 'Perbaharui permohonan ini', true));
    else { acts.push(b('apply', 'Check form mapping', 'フォーム対応を確認', 'Semak pemetaan borang')); acts.push(b('connector', 'Fill the mock form', 'モックフォームに入力', 'Isi borang olok-olok', a.internalStage === 'Approved for filing')); }
    return `<section class="cf-assist" aria-label="MERANTI Assistant"><div><b>MERANTI Assistant</b> <span class="tiny">${V('Works on this application; no copy is created.', 'この申請を直接使います。コピーは作りません。', 'Menggunakan permohonan ini; tiada salinan dibuat.')}</span></div>${prep ? `<div class="actions">${acts.join('')}</div>` : `<span class="tiny">${V('Your role continues manually in this application. Roles that can prepare applications can use the Assistant.', 'この役割は申請画面で手動で作業します。Assistantは申請を準備できる役割が利用できます。', 'Peranan anda meneruskan secara manual dalam permohonan ini. Peranan yang boleh menyediakan permohonan boleh menggunakan Assistant.')}</span>`}</section>`;
  }
  const cfApps = rsAppsView;
  rsAppsView = function () {
    const f = frag(cfApps()); if (S.rsApp && rsApp(S.rsApp)?.buyer === org()) return html(f);
    if (!mxIsBuyer(org()) || !asAvailable() || !asPrep()) return html(f);
    if (mxRegFor(org())?.done && !v02().applications.some((x) => x.buyer === org() && asIsBaseline(x))) f.appendChild(frag(`<section class="cf-assist" id="cf-onb-assist" aria-label="MERANTI Assistant"><div><b>${V('New to MERANTI?', '初めての方へ', 'Baru di MERANTI?')}</b> <span class="tiny">${V('Bring in a past application, or compare your records with simulated data. You can also continue manually.', '過去の申請を取り込むか、模擬データと記録を比較できます。手動でも進められます。', 'Bawa masuk permohonan lepas, atau bandingkan rekod dengan data simulasi. Anda juga boleh teruskan secara manual.')}</span></div><div class="actions"><button class="btn small" data-cf-assist="retrieve" onclick="cfAssist('retrieve','','apps')">${V('Bring in a past application', '過去の申請を取り込む', 'Bawa masuk permohonan lepas')}</button><button class="btn small" data-cf-assist="sync" onclick="cfAssist('sync','','apps')">${V('Compare records', '記録を比較', 'Bandingkan rekod')}</button></div></section>`));
    f.querySelectorAll('button[onclick^="S.rsApp="]').forEach((b) => { const id = (b.getAttribute('onclick').match(/S\.rsApp='([^']+)'/) || [])[1], a = id && rsApp(id); if (a && asIsBaseline(a)) b.insertAdjacentHTML('afterend', ` <button class="btn small" data-cf-assist="renew" onclick="cfAssist('renew','${esc(id)}','apps')">${V('Renew', '更新する', 'Perbaharui')}</button>`); });
    return html(f);
  };
  const cfInts = rsIntegrationsView;
  rsIntegrationsView = function () { return (asAvailable() && asPrep() ? v02Card(V('Compare records (simulated)', '記録の比較（模擬）', 'Bandingkan rekod (simulasi)'), `<p class="help">${V('MERANTI Assistant compares your records with simulated MYeHALAL, MyHALALINGREDIENTS and e-Cert data. Differences are decided by a person.', 'MERANTIアシスタントが、模擬のMYeHALAL・MyHALALINGREDIENTS・e-Certと自社の記録を比較します。差異は人が判断します。', 'MERANTI Assistant membandingkan rekod anda dengan data simulasi MYeHALAL, MyHALALINGREDIENTS dan e-Cert. Perbezaan diputuskan oleh manusia.')}</p><button class="btn primary" data-cf-assist="sync" onclick="cfAssist('sync','','integrations')">${V('Start comparison', '比較を開始', 'Mulakan perbandingan')}</button>`) : '') + cfInts(); };

  // FIX-10: where each proposed template can be checked. A pointer for the expert, not a rule: no readiness check uses it.
  window.CF_SCHEME_REF = { PR: ['18(1)', 'MS 1500:2019'], PM: ['18(4)', 'MS 1500:2019'], SC03: ['18(2)', 'MS 2634:2019'], SC04: ['18(3)', 'MS 2424:2019'], SC05: ['18(5)', 'MS 2738:2023'], SC06: ['18(6)', 'MS 2400-1/-2/-3:2019'], SC07: ['18(7)', 'MS 1500:2009, MS 1500:2019'], OEM: ['18(8)', 'standard of the product category'], SC09: ['18(9)', 'MS 2636:2019'] };
  const cfSchemes = rsSchemesView;
  rsSchemesView = function () {
    return cfSchemes() + `<section id="cf-scheme-ref">${v02Card(V('Where to check each scheme', 'スキームごとの確認先', 'Rujukan untuk setiap skim'), `<div class="notice">${V('These references help a halal expert check the demo templates. They follow the manual as amended by JAKIM Circular 1/2026, in force from 1 April 2026. Capsules, gelatin, collagen and marshmallow also need the self-monitoring tests in Circular 1/2025. The documents were read from copies and this list is not confirmed by an authority.', 'ハラール専門家がデモ用テンプレートを確認するための参照先です。JAKIM通達1/2026による改正後のマニュアル（2026年4月1日施行）に基づきます。カプセル、ゼラチン、コラーゲン、マシュマロには、通達1/2025の自主検査も必要です。写しを読んで作成した一覧で、当局の確認は受けていません。', 'Rujukan ini membantu pakar halal menyemak templat demo. Ia mengikut manual yang dipinda oleh Pekeliling JAKIM 1/2026, berkuat kuasa mulai 1 April 2026. Kapsul, gelatin, kolagen dan marshmallow juga memerlukan ujian pemantauan kendiri dalam Pekeliling 1/2025. Dokumen dibaca daripada salinan dan senarai ini tidak disahkan oleh pihak berkuasa.')} <b>VALIDATION REQUIRED</b></div>` + `<ul class="cf-list">${RS_SCHEMES.map((x) => ((c, std) => `<li data-cf-ref="${x.code}"><div><b>${x.no}</b> · ${L(x.en, x.ja)}<div class="tiny">${V('MPPHM (Domestic) 2020 (amended 2026), clauses 4, 5, 17 and ' + c, 'MPPHM（国内）2020（2026年改正） 第4・5・17条、第' + c + '条', 'MPPHM (Domestik) 2020 (Pindaan 2026), klausa 4, 5, 17 dan ' + c)} · ${V('Standard named there', '記載されている規格', 'Standard yang dinamakan')}: ${x.code === 'OEM' ? V('standard of the product category', '製品カテゴリーに対応する規格', 'standard mengikut kategori produk') : esc(std)}</div></div></li>`)(...CF_SCHEME_REF[x.code])).join('')}</ul>`)}</section>`;
  };

  /* ================================================================ FIX-03 exact readiness focus + evidence to request */
  function cfExact(a, item) {
    const ev = rsEvidence(a), ings = rsIngredients(a);
    if (item === 'products') return rsSkuOptions(a.buyer).length || a.scheme === 'PM' ? null : { nav: 'records', sel: rsEvRows(a.buyer).length || v02().ingredients.some((i) => i.buyer === a.buyer) ? '#cf-bom-sku' : '#cf-mat-supplier' };
    if (item === 'ingredients') { const b = ings.find((i) => i.status !== 'Verified'); return b ? { nav: 'records', sel: `[data-cf-ing="${b.id}"]` } : { tab: 'products', sel: '[data-sku-key]:not(:checked)' }; }
    if (item === 'myhi') { const b = ings.find((i) => v02().myhi[i.id]?.state === 'Discrepancy'); return b ? { tab: 'products', sel: `[data-ing-key="${b.id}"]` } : null; }
    if (item === 'evidence') { const b = ev.find((r) => r.missing || ['expired', 'invalid'].includes(r.date?.code)); return { tab: 'evidence', sel: b ? `[data-ev-key="${b.key}"]` : rsEvRows(a.buyer).length ? '[data-ev-key]' : '#cf-ev-empty' }; }
    if (item === 'evidenceReviewed') { const b = ev.find((r) => !r.missing && !['Evidence Verified for Internal Use', 'Information Verified'].includes(r.evidence)); if (b && !String(b.key).startsWith('PDOC:') && v06AllowedTab('certificates')) return { nav: 'certificates', cert: b.key, sel: ['#mx-dim-issuer:not([disabled])', '#mx-cert-detail'] }; return b ? { tab: 'evidence', sel: `[data-ev-key="${b.key}"]` } : null; }
    if (item === 'training') return { nav: 'training', sel: '#rs-tr-title' };
    return null;
  }
  window.cfExact = cfExact;
  const cfGoReady = cxGoReady;
  cxGoReady = window.cxGoReady = function (appId, item) {
    const a = rsApp(appId), t = a && a.buyer === org() && cfExact(a, item); if (!t || (t.nav && !v06AllowedTab(t.nav))) return cfGoReady(appId, item);
    const x = rsReadiness(a).find((r) => r.id === item); S.rsApp = appId; S.cxFrom = { app: appId, item, label: x?.en || item };
    if (t.nav) { if (t.cert) { S.mxCert = t.cert; S.mxCertFilter = 'all'; } v06Navigate(t.nav); S.cxFrom = { app: appId, item, label: x?.en || item }; render(); } else { S.rsTab = t.tab; render(); }
    focusSoon(t.sel);
  };
  const cfDetail = rsDetail;
  rsDetail = function (a) {
    const f = frag(cfDetail(a)), t = S.rsTab || 'overview', body = f.querySelector('.rs-body');
    if (t === 'overview' && body) body.insertAdjacentHTML('beforebegin', cfAssistActions(a));
    if (t === 'review' && body && !v02().approvalTemplates?.[a.buyer]?.['application-package']?.steps?.length) body.insertAdjacentHTML('afterbegin', `<div class="notice" role="status">${V('No approval workflow is set for this company yet, so the application cannot be submitted for review.', 'この会社の承認フローが未設定のため、社内レビューに提出できません。', 'Aliran kelulusan syarikat ini belum ditetapkan, jadi permohonan tidak boleh dihantar untuk semakan.')} ${v06AllowedTab('approvals') ? `<button class="btn small" onclick="v06Navigate('approvals')">${V('Set approval workflow', '承認フローを設定', 'Tetapkan aliran kelulusan')}</button>` : ''}</div>`);
    if (t === 'evidence' && body) {
      const rows = rsEvRows(a.buyer), can = mxCan('request.create').ok && mxIsBuyer(a.buyer);
      if (!rows.length) body.insertAdjacentHTML('beforeend', `<div id="cf-ev-empty" class="notice" tabindex="-1">${V('No evidence is recorded yet. Add a supplier and its certificate, then return here.', '証拠の記録がまだありません。サプライヤーと証明書を追加してから戻ってください。', 'Belum ada bukti direkodkan. Tambah pembekal dan sijilnya, kemudian kembali ke sini.')} ${v06AllowedTab('records') ? `<button class="btn small" onclick="S.cxFrom={app:'${esc(a.id)}',item:'evidence',label:'Evidence'};v06Navigate('records')">${V('Add evidence', '証拠を追加', 'Tambah bukti')}</button>` : ''}</div>`);
      body.querySelectorAll('[data-ev-key^="PRD:"]').forEach((box) => { const key = box.getAttribute('data-ev-key'), r = rows.find((x) => x.key === key), p = r && v02().products.find((x) => x.id === r.product), cell = box.closest('tr')?.lastElementChild; if (!p || !cell || !(a.docs || []).includes(key)) return;
        const need = ['expired', 'invalid', 'soon', 'unknown'].includes(r.date.code) || !['Evidence Verified for Internal Use', 'Information Verified'].includes(r.evidence), open = !p.privateTo && mxActiveRequest(p.id); if (!need && !open) return;
        cell.insertAdjacentHTML('beforeend', p.privateTo ? `<div class="tiny">${V('Own record: update it in Ingredients & products.', '自社記録：「原材料・製品」で更新します。', 'Rekod sendiri: kemas kini dalam Bahan & produk.')}</div>` : `<div><button class="btn small" data-cf-evreq="${esc(p.id)}" onclick="cfRequest('${esc(p.id)}','${esc(a.id)}','${['expired', 'soon', 'invalid'].includes(r.date.code) ? 'renewal' : 'evidence'}')" ${can ? '' : 'disabled'}>${open ? V('Open request', '依頼を開く', 'Buka permintaan') + ' ' + esc(open.id) : V('Request from supplier', 'サプライヤーに依頼', 'Minta daripada pembekal')}</button></div>`); });
    }
    return html(f);
  };
  // Return link on the other screens a readiness item can open.
  const cfStudio = v02studio;
  v02studio = function () {
    const h = cfStudio(), f = S.cxFrom, t = v02().tab; if (!f || !['certificates', 'records'].includes(t)) return cfAudit(h, t); const a = rsApp(f.app); if (!a || a.buyer !== org()) return h;
    const n = rsReadiness(a), it = n.find((x) => x.id === f.item);
    return `<div class="notice cx-from" role="status">${L('Opened from the readiness item', '準備項目から開きました')}: <b>${it ? L(it.en, it.ja) : esc(f.label)}</b> (${esc(a.id)}) · ${L('Readiness', '準備状況')} ${n.filter((x) => x.ok).length} / ${n.length} <button class="btn small" onclick="cxBackToReadiness()">← ${L('Back to readiness', '準備状況に戻る')}</button></div>` + h;
  };
  if (typeof screens === 'object') screens.v02studio = v02studio;
  function cfAudit(h, t) { return t === 'auditboard' ? cfOpenItems() + cfNoticesCard() + h : h; }
  const cfNav = v06Navigate; v06Navigate = function (tab) { if (!['certificates', 'records', 'training', 'auditboard', 'apps'].includes(tab)) S.cxFrom = null; if (tab !== 'request') S.mxPrefill = null; return cfNav.apply(this, arguments); };

  /* ================================================================ tasks for the new work items */
  const cfItems = mxWorkItems;
  mxWorkItems = function () {
    const items = cfItems(), o = org(); if (!mxMember(S.user, o) || !mxIsBuyer(o)) return items; const r = role(), add = [], rev = mxCan('cert.review').ok, base = { blocks: true, impactType: 'supplier', due: '', dueIn: null, overdue: false, ownerOrg: o, severity: 'high' };
    for (const { n, r: rc } of cfNoticeRows()) if (rc.status === 'New') add.push({ ...base, id: 'NOTICE:' + n.id, kind: 'notice', title: V('Supplier change: ', 'サプライヤーの変更: ', 'Perubahan pembekal: ') + n.name, reason: n.old + ' → ' + n.next, ownerRole: 'Quality Assurance / Halal Executive', actionable: rev, state: rev ? 'action' : 'waiting', next: V('Assess the impact', '影響を評価', 'Nilai kesan'), completion: V('Impact assessment started or “no impact” recorded', '影響評価の開始または「影響なし」の記録', 'Penilaian kesan dimulakan atau “tiada kesan” direkodkan'), record: n.id, go: "v06Navigate('auditboard')" });
    for (const i of v02().impacts.filter((x) => x.buyer === o && x.origin === 'change-notice' && ['QA Review Pending', 'QA Verified'].includes(x.status))) { if (items.some((x) => x.record === i.id)) continue; const who = i.status === 'QA Verified' ? 'Halal Executive' : 'Quality Assurance'; add.push({ ...base, id: 'IMPACT:' + i.id, kind: 'impact', title: V('Impact assessment: ', '影響評価: ', 'Penilaian kesan: ') + i.item, reason: i.previous + ' → ' + i.current, ownerRole: who, actionable: r === who, state: r === who ? 'action' : 'waiting', next: who === 'Quality Assurance' ? V('Verify assessment (QA)', '評価を確認（QA）', 'Sahkan penilaian (QA)') : V('Decide on CAPA and close', 'CAPAの要否を判断してクローズ', 'Tentukan CAPA dan tutup'), completion: V('Assessment closed internally', '評価を社内クローズ', 'Penilaian ditutup secara dalaman'), record: i.id, go: `S.asImpactFocus='${esc(i.id)}';v06Navigate('auditboard')` }); }
    if (asAvailable()) for (const c of cfRenewalCandidates(o)) if (c.expiry && ['expired', 'soon'].includes(c.date.code) && !c.draft) add.push({ ...base, id: 'RENEW:' + c.app.id, kind: 'renewal', impactType: 'application', severity: c.date.code === 'expired' ? 'critical' : 'high', title: V('Renew application: ', '申請を更新: ', 'Perbaharui permohonan: ') + c.app.id + ' · ' + c.app.name, reason: V('Certificate expiry', '証明書の期限', 'Tarikh luput sijil') + ': ' + c.expiry, ownerRole: 'Halal Executive', actionable: r === 'Halal Executive', state: r === 'Halal Executive' ? 'action' : 'waiting', next: V('Start the renewal', '更新を開始', 'Mulakan pembaharuan'), completion: V('Renewal draft created', '更新ドラフトの作成', 'Draf pembaharuan dibuat'), record: c.app.id, go: "v06Navigate('renewals')" });
    return add.length ? mxRankWork(items.concat(add)) : items;
  };

  /* ================================================================ FIX-02 HDI review workspace */
  const CF_FX = (o) => o === HDI_UNK ? V('Recorded as unknown. It stays an open point.', '不明として記録し、未確定のまま残します。', 'Direkod sebagai tidak diketahui.') : o === HDI_REM ? V('Your record stays unchanged; the source value is kept as a remark.', '自社の記録は変えず、取込元の値を備考に残します。', 'Rekod anda tidak berubah; nilai sumber disimpan sebagai catatan.') : o === HDI_EVI ? V('Creates an evidence task on the imported application.', '取り込んだ申請に、追加資料のタスクを作成します。', 'Mencipta tugasan bukti pada permohonan yang diimport.') : o === HDI_STOP ? V('Stops this import. Nothing is imported.', 'この取込を中止します。何も取り込みません。', 'Menghentikan import ini. Tiada apa-apa diimport.') : /^Link to existing|^Confirm/.test(o) ? V('Uses the existing record. Nothing new is created.', '既存の記録を使います。新規作成はしません。', 'Menggunakan rekod sedia ada.') : /^Stage/.test(o) ? V('Sends a new row to the Review Inbox. It is not published by the import.', 'レビュー受信箱に新しい行を送ります。取込だけでは公開されません。', 'Menghantar baris baharu ke Peti Semakan.') : /^Exclude/.test(o) ? V('Left out of the import.', '取込から除外します。', 'Dikecualikan daripada import.') : '';
  const cfHdi = () => (S.cfHdi = S.cfHdi || {});
  function cfHdiState(s) { const st = cfHdi(); return (st[s.id] = st[s.id] || { key: s.data.uiSel || '', q: '', draft: null, pane: 'list', ask: '' }); }
  const cfNeeds = (i) => !!i.needsReview && !i.decision;
  function cfHdiItems(s) { const st = cfHdiState(s), f = (S.cxHdi && S.cxHdi[s.id]) || 'all', t = st.q.toLowerCase(), all = s.data.items.filter((i) => (f === 'all' || (f === 'action' ? cfNeeds(i) : i.hdiStatus === f)) && (!t || [i.entity, i.label, i.sourceValue, i.merantiValue].join(' ').toLowerCase().includes(t))); return all.filter(cfNeeds).concat(all.filter((i) => !cfNeeds(i) && i.needsReview), all.filter((i) => !i.needsReview)); }
  window.cfHdiItems = cfHdiItems;
  // Provenance is shown only where a parsed field really carries it; otherwise the screen says that it is not recorded.
  function cfProv(s, i) { const fs = s.data.fields || [], v = (x) => String(x ?? '').trim().toLowerCase(), want = [v(i.sourceValue), v(i.label)].filter((x) => x && x !== '—'); return fs.filter((f) => f.value != null && want.includes(v(f.value))).slice(0, 4); }
  window.cfHdiPick = function (sid, key, force) {
    const s = asSession(sid); if (!s) return; const st = cfHdiState(s); if (st.draft && st.draft.key !== key && !force) { st.ask = key; render(); document.querySelector('[data-cf-ask] button')?.focus(); return; }
    if (force) st.draft = null; st.ask = ''; st.key = key; st.pane = 'detail'; s.data.uiSel = key; persist(); render(); document.getElementById('cf-hdi-h')?.focus();
  };
  window.cfHdiBack = function (sid) { const s = asSession(sid); if (!s) return; const st = cfHdiState(s); if (st.draft) { st.ask = '@list'; return render(); } st.pane = 'list'; render(); document.querySelector('[data-cf-item][aria-current="true"]')?.focus(); };
  window.cfHdiDraft = function (sid, key, v) { const s = asSession(sid); if (!s) return; const i = s.data.items.find((x) => x.key === key); cfHdiState(s).draft = i && i.decision === v ? null : { key, v }; const b = document.getElementById('cf-hdi-save'), n = document.getElementById('cf-hdi-dirty'); if (b) b.disabled = !cfHdiState(s).draft; if (n) n.hidden = !cfHdiState(s).draft; };
  window.cfHdiSave = function (sid) {
    const s = asSession(sid), st = s && cfHdiState(s), dr = st?.draft; if (!dr) return; const ask = st.ask; hdiDecide(sid, dr.key, dr.v); if (s.data.items.find((x) => x.key === dr.key)?.decision !== dr.v) return;
    st.draft = null; st.ask = ''; if (ask === '@list') { st.pane = 'list'; return render(); } const nx = ask ? s.data.items.find((x) => x.key === ask) : cfHdiItems(s).find(cfNeeds); if (nx) { st.key = nx.key; s.data.uiSel = nx.key; } persist(); render(); document.getElementById('cf-hdi-h')?.focus();
  };
  window.cfHdiDiscard = function (sid) { const s = asSession(sid), st = s && cfHdiState(s); if (!st) return; const t = st.ask; st.draft = null; st.ask = ''; if (t && t !== '@list') return cfHdiPick(sid, t, true); if (t === '@list') st.pane = 'list'; render(); };
  window.cfHdiStep = function (sid, d) { const s = asSession(sid); if (!s) return; const l = cfHdiItems(s), i = l.findIndex((x) => x.key === cfHdiState(s).key), n = l[i + d]; if (n) cfHdiPick(sid, n.key); };
  window.cfHdiSearch = function (sid, v) { const s = asSession(sid); if (!s) return; cfHdiState(s).q = v; render(); const el = document.getElementById('cf-hdi-q'); if (el) { el.focus(); el.setSelectionRange(v.length, v.length); } };
  function cfHdiHtml(s, can, rv) {
    const st = cfHdiState(s), items = cfHdiItems(s), all = s.data.items; let cur = items.find((i) => i.key === st.key) || items[0]; const open = all.filter(cfNeeds).length, need = all.filter((i) => i.needsReview).length;
    const li = (i) => `<li><button class="cf-hdi-item ${cur && i.key === cur.key ? 'on' : ''}" data-cf-item="${esc(i.key)}" ${cur && i.key === cur.key ? 'aria-current="true"' : ''} onclick="cfHdiPick('${esc(s.id)}','${esc(i.key)}')"><span class="cf-hdi-t"><span class="tiny">${esc(L(i.entity, i.entity))}</span><b>${esc(i.label)}</b></span><span class="cf-hdi-s">${hdiPill(i.hdiStatus)}<span class="tiny">${cfNeeds(i) ? V('Decision needed', '判断が必要', 'Perlu keputusan') : i.needsReview ? V('Decided', '判断済み', 'Telah diputuskan') : V('No decision needed', '判断不要', 'Tiada keputusan diperlukan')}</span></span></button></li>`;
    const act = items.filter((i) => i.needsReview), auto = items.filter((i) => !i.needsReview);
    const list = `<div class="cf-hdi-list"><label class="cf-hdi-search"><span class="tiny">${V('Search records', '記録を検索', 'Cari rekod')}</span><input id="cf-hdi-q" type="search" value="${esc(st.q)}" oninput="cfHdiSearch('${esc(s.id)}',this.value)"></label><p class="tiny" role="status"><b>${need - open}</b> / ${need} ${V('required decisions made', '件の必須判断が完了', 'keputusan wajib dibuat')} · ${items.length} ${V('shown', '件を表示', 'dipaparkan')}</p>${act.length ? `<ul>${act.map(li).join('')}</ul>` : ''}${auto.length ? `<details ${act.length && !(cur && !cur.needsReview) ? '' : 'open'}><summary>${V('No decision needed', '判断不要', 'Tiada keputusan diperlukan')} (${auto.length})</summary><ul>${auto.map(li).join('')}</ul></details>` : ''}${items.length ? '' : `<p class="tiny">${L('No records in this filter.', 'この絞り込みに該当する記録はありません。')}</p>`}</div>`;
    let det = `<div class="cf-hdi-detail"><p class="tiny">${V('Choose a record on the left.', '左から記録を選んでください。', 'Pilih rekod di sebelah kiri.')}</p></div>`;
    if (cur) { const dr = st.draft && st.draft.key === cur.key ? st.draft.v : cur.decision, pv = cfProv(s, cur), ix = items.indexOf(cur), edit = rv && can && cur.needsReview && s.step === 5;
      det = `<article class="cf-hdi-detail" aria-labelledby="cf-hdi-h"><button class="btn small cf-hdi-back" onclick="cfHdiBack('${esc(s.id)}')">← ${V('Back to list', '一覧に戻る', 'Kembali ke senarai')}</button><div class="row between"><h3 id="cf-hdi-h" tabindex="-1">${esc(L(cur.entity, cur.entity))} · ${esc(cur.label)}</h3>${hdiPill(cur.hdiStatus)}</div><p class="tiny">${cur.needsReview ? `<b>${V('Required', '必須', 'Wajib')}</b> · ${V('this record cannot be imported without your decision', '判断がないと取り込めません', 'rekod ini tidak boleh diimport tanpa keputusan anda')}` : V('Optional', '任意', 'Pilihan') + ' · ' + esc(cur.decision || '—')}</p>
        <div class="cf-hdi-cmp"><div><span class="tiny">${V('In the documents', '書類の値', 'Dalam dokumen')}</span><b>${esc(cur.sourceValue)}</b></div><div><span class="tiny">${V('In MERANTI', 'MERANTIの値', 'Dalam MERANTI')}</span><b>${esc(cur.merantiValue)}</b></div></div>${cur.note ? `<p>${esc(cur.note)}</p>` : ''}
        <div class="cf-hdi-prov"><span class="tiny">${V('Read from', '読み取り元', 'Dibaca daripada')}</span> ${pv.length ? pv.map((x) => hdiSrc(x)).join(' ') : `<span class="tiny">${V('No single file location is recorded for this value.', 'この値には単一のファイル位置が記録されていません。', 'Tiada lokasi fail tunggal direkodkan untuk nilai ini.')}</span>`}</div>
        ${cur.needsReview ? `<fieldset class="cf-hdi-opts" ${edit ? '' : 'disabled'}><legend>${V('Your decision', 'あなたの判断', 'Keputusan anda')}</legend>${cur.options.map((o, n) => `<label><input type="radio" name="cf-hdi-opt" id="cf-hdi-o${n}" value="${esc(o)}" ${dr === o ? 'checked' : ''} onchange="cfHdiDraft('${esc(s.id)}','${esc(cur.key)}',this.value)"><span>${esc(L(o, o))}<span class="tiny">${CF_FX(o)}</span></span></label>`).join('')}</fieldset>${edit ? `<div class="actions"><button class="btn primary" id="cf-hdi-save" onclick="cfHdiSave('${esc(s.id)}')" ${st.draft ? '' : 'disabled'}>${V('Save decision', '判断を保存', 'Simpan keputusan')}</button><span id="cf-hdi-dirty" class="tiny" ${st.draft ? '' : 'hidden'}>${V('Not saved yet', '未保存', 'Belum disimpan')}</span></div>` : `<p class="tiny">${s.step === 5 ? V('Waiting for QA or the Halal Executive.', 'QAまたはHalal Executiveの判断待ちです。', 'Menunggu QA atau Eksekutif Halal.') : V('Decisions are made in the next step.', '判断は次のステップで行います。', 'Keputusan dibuat pada langkah seterusnya.')}</p>`}${cur.decidedBy ? `<p class="tiny">${V('Decided by', '判断者', 'Diputuskan oleh')}: ${esc(person(cur.decidedBy)?.name || cur.decidedBy)}</p>` : ''}` : ''}
        ${st.ask ? `<div class="notice" role="alertdialog" aria-label="${V('Unsaved decision', '未保存の判断', 'Keputusan belum disimpan')}" data-cf-ask>${V('This decision is not saved.', 'この判断は保存されていません。', 'Keputusan ini belum disimpan.')} <button class="btn small primary" onclick="cfHdiSave('${esc(s.id)}')">${V('Save and continue', '保存して続ける', 'Simpan dan teruskan')}</button> <button class="btn small" onclick="cfHdiDiscard('${esc(s.id)}')">${V('Discard', '破棄', 'Buang')}</button></div>` : ''}
        <div class="cf-hdi-nav"><button class="btn small" onclick="cfHdiStep('${esc(s.id)}',-1)" ${ix > 0 ? '' : 'disabled'}>← ${V('Previous', '前へ', 'Sebelumnya')}</button><span class="tiny">${ix + 1} / ${items.length}</span><button class="btn small" onclick="cfHdiStep('${esc(s.id)}',1)" ${ix < items.length - 1 ? '' : 'disabled'}>${V('Next', '次へ', 'Seterusnya')} →</button></div></article>`; }
    return `<div class="cf-hdi" data-pane="${st.pane}">${list}${det}</div>`;
  }
  const cfMatchView = hdiMatchView;
  hdiMatchView = function (s, can, rv) {
    const h = cfMatchView(s, can, rv); if (![4, 5].includes(s.step) || !s.data.items) return h; const f = frag(h), t = f.querySelector('.hdi-table'); if (!t) return h;
    const d = document.createElement('details'); d.className = 'cf-hdi-alt'; if (S.cfHdiTable) d.open = true; d.setAttribute('ontoggle', 'S.cfHdiTable=this.open'); d.innerHTML = `<summary>${V('Table view', '表で見る', 'Paparan jadual')}</summary>`; t.replaceWith(d); d.appendChild(t); d.insertAdjacentHTML('beforebegin', cfHdiHtml(s, can, rv)); return html(f);
  };
  const cfConfirm = hdiConfirm; hdiConfirm = function (sid) { const s = asSession(sid); if (s && cfHdiState(s).draft) return asDeny('Save or discard the open decision first.', sid); return cfConfirm(sid); };
  Object.assign(MS_DICT, {
    'Active (not filed, not historical)': 'Aktif (belum difailkan, bukan sejarah)', 'Readiness incomplete': 'Kesediaan belum lengkap', 'Facility (optional)': 'Fasiliti (pilihan)', 'Whole organization': 'Seluruh organisasi',
    'Simulated: no email is sent, and an accepted invitation does not create a new demo sign-in by itself. You can open a simulated demo identity for an accepted invitation. Role changes for existing members stay in the demo controls.': 'Simulasi: tiada e-mel dihantar, dan jemputan yang diterima tidak mencipta log masuk demo baharu dengan sendirinya. Anda boleh membuka identiti demo simulasi untuk jemputan yang diterima. Perubahan peranan ahli sedia ada kekal dalam kawalan demo.',
    'Waiting for the supplier': 'Menunggu pembekal', 'Internal approval pending': 'Kelulusan dalaman belum selesai', 'Completed or superseded': 'Selesai atau diganti', 'Requested': 'Diminta',
  });
  window.addEventListener('beforeunload', (e) => { if (Object.values(S.cfHdi || {}).some((x) => x && x.draft)) { e.preventDefault(); e.returnValue = ''; } });
})();
