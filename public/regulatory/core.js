/* MERANTI platform Ver 2.7 candidate — shared record engine for regulatory and industry records (B001–B061).
 * One store (D.v02.rg), one permission function (RG.can), one life cycle and one trace for every record type. The types are
 * declared in types-*.js; no scheme has its own database. Products, ingredients, BOM, facilities, evidence, applications and
 * CAPA stay in their existing stores and are referenced by ID.
 *
 * Boundaries kept here:
 *  - Every list, read and change re-checks membership, role, company, facility, scheme and state when it runs.
 *  - A record counts as current only when a person accepted this version and everything it refers to is still current.
 *  - "Accepted" is an internal review by the company. It is never an official approval, certificate or eligibility decision.
 * Synthetic data only. Browser simulation, not server-side security. */
(function () {
  'use strict';
  const RG = (window.RG = {});
  RG.types = {}; RG.order = [];
  const T = (RG.T = (a) => (Array.isArray(a) ? L3(a[0], a[1], a[2]) : a));
  const org = () => v02().activeOrg, role = () => mxMembership(S.user, org())?.role || '';

  /* ---------------------------------------------------------------- store (additive, idempotent) */
  RG.migrate = (d) => { if (d && !d.rg) d.rg = { schema: 1, seq: 0, records: [] }; return d; };
  const v02Prev = v02; v02 = function () { return RG.migrate(v02Prev()); };
  const store = (RG.store = () => v02().rg);
  RG.raw = (id) => store().records.find((r) => r.id === id) || null; // engine internal: no permission check
  const nextId = (p) => p + '-' + String(++store().seq).padStart(4, '0');

  /* ---------------------------------------------------------------- roles */
  const HE = 'Halal Executive', QA = 'Quality Assurance', RD = 'R&D', PR = 'Procurement', PIC = 'Food Premises PIC', HQ = 'Restaurant HQ', OQ = 'OEM Factory QA', BQ = 'Brand Owner QA', LC = 'Logistics Coordinator', SV = 'Slaughterhouse Supervisor';
  RG.ROLES = { HE, QA, RD, PR, PIC, HQ, OQ, BQ, LC, SV };
  RG.PREP = [HE, QA, RD, PIC, HQ, OQ, LC, SV]; RG.REVIEW = [HE, QA, HQ, OQ];

  /* ---------------------------------------------------------------- type declarations */
  const ST = (RG.STATES = {
    Draft: ['Draft', '下書き', 'Draf'], 'In review': ['In review', '確認中', 'Dalam semakan'], Returned: ['Returned', '差戻し', 'Dikembalikan'], Accepted: ['Accepted internally', '社内確認済み', 'Diterima secara dalaman'], 'On hold': ['On hold', '保留', 'Ditahan'], Retired: ['Retired', '終了', 'Ditamatkan'],
  });
  RG.words = (o) => Object.assign(ST, o);
  const FLOW = [
    { id: 'submit', from: ['Draft', 'Returned'], to: 'In review', who: 'prep', label: ['Submit for review', '確認に提出', 'Hantar untuk semakan'], ready: true },
    { id: 'accept', from: ['In review'], to: 'Accepted', who: 'review', other: true, label: ['Accept (internal review)', '確認済みにする（社内）', 'Terima (semakan dalaman)'], ready: true, accept: true },
    { id: 'return', from: ['In review'], to: 'Returned', who: 'review', reason: true, label: ['Return with a reason', '理由を付けて差戻す', 'Kembalikan dengan sebab'] },
    { id: 'recheck', from: ['Accepted'], to: 'Accepted', who: 'review', reason: true, when: (r) => RG.stale(r).length > 0, ready: true, accept: true, bump: true, label: ['Confirm after the change', '変更後の内容を確認', 'Sahkan selepas perubahan'] },
    { id: 'hold', from: ['Accepted'], to: 'On hold', who: 'any', reason: true, label: ['Put on hold', '保留にする', 'Tahan'] },
    { id: 'release', from: ['On hold'], to: 'Accepted', who: 'review', reason: true, other: true, ready: true, accept: true, bump: true, label: ['Release the hold', '保留を解除', 'Lepaskan tahanan'] },
    { id: 'retire', from: ['Accepted', 'On hold'], to: 'Retired', who: 'review', reason: true, label: ['Retire', '終了する', 'Tamatkan'] },
  ];
  /* def: { t, ids, name, schemes|'*', kinds, fields, evidence:'req'|'opt'|'no', key, check, flow, ok, edit, prep, review, view, party, expiry, due } */
  RG.type = function (d) {
    const def = { schemes: '*', evidence: 'req', flow: FLOW, ok: ['Accepted'], start: 'Draft', edit: ['Draft', 'Returned', 'Accepted', 'On hold'], prep: RG.PREP, review: RG.REVIEW, fields: [], group: 'industry', ...d };
    def.view = def.view || [...new Set(def.prep.concat(def.review))]; def.field = Object.fromEntries(def.fields.map((f) => [f.k, f])); def.stepped = new Set(def.flow.flatMap((s) => s.set || [])); RG.types[def.t] = def; RG.order.push(def.t); return def;
  };
  RG.FLOW = FLOW;
  // field('k',[en,ja,ms],'type',{...})
  RG.f = (k, label, type = 'text', o = {}) => ({ k, label, type, ...o });
  RG.typeName = (def, scheme) => T(def.names?.[scheme] || def.name);

  /* ---------------------------------------------------------------- where a type applies */
  RG.orgSchemes = (o = org()) => { const s = new Set(rsFacilities(o).flatMap((f) => f.schemes || [])); const own = v02Org(o)?.scheme; if (own) s.add(own); if (mxOrgKind(o) === 'oem' || mxOrgKind(o) === 'brand') s.add('OEM'); return RS_SCHEMES.map((x) => x.code).filter((c) => s.has(c)); };
  const facSchemes = (o, id) => { const f = rsFacilities(o).find((x) => x.id === id); return f?.schemes?.length ? f.schemes : RG.orgSchemes(o); };
  RG.applies = (def, o = org()) => { const k = mxOrgKind(o); if (['supplier', 'distributor', ''].includes(k)) return false; if (def.kinds && !def.kinds.includes(k)) return false; return k === 'brand' ? !!def.brand : def.schemes === '*' || RG.orgSchemes(o).some((s) => def.schemes.includes(s)); };

  /* ---------------------------------------------------------------- one permission decision, deny by default */
  const no = (en, ja, ms) => ({ ok: false, reason: en, words: [en, ja, ms] });
  const OK = { ok: true };
  const N = (RG.NO = {
    member: no('Only an active member of this company can use this record.', 'この会社の在籍メンバーだけが利用できます。', 'Hanya ahli aktif syarikat ini boleh menggunakan rekod ini.'),
    type: no('Unknown record type.', '不明な記録の種類です。', 'Jenis rekod tidak diketahui.'),
    action: no('Unknown action.', '不明な操作です。', 'Tindakan tidak diketahui.'),
    scheme: no('This record type does not apply to the schemes of this company.', 'この会社のスキームでは使わない記録です。', 'Jenis rekod ini tidak terpakai bagi skim syarikat ini.'),
    role: no('Your role cannot do this.', 'あなたの役割ではこの操作はできません。', 'Peranan anda tidak boleh melakukan ini.'),
    fac: no('You are not assigned to this facility.', 'この施設の担当ではありません。', 'Anda tidak ditugaskan kepada fasiliti ini.'),
    gone: no('Record not found in your company.', 'この会社の記録に見つかりません。', 'Rekod tidak ditemui dalam syarikat anda.'),
    state: no('This is not possible in the current state.', '現在の状態ではできません。', 'Ini tidak boleh dilakukan dalam status semasa.'),
    self: no('Another person must review this record.', '別の人が確認する必要があります。', 'Orang lain mesti menyemak rekod ini.'),
  });
  const partyOf = (r) => { const d = RG.types[r.t]; return d?.party ? d.party(r) : []; };
  // side: 'own' = member of the owning company, 'party' = member of a company named by the record
  RG.side = (r, o = org()) => (r.org === o ? 'own' : partyOf(r).includes(o) ? 'party' : '');
  RG.can = function (action, t, r) {
    const o = org(), d = Object.prototype.hasOwnProperty.call(RG.types, t) ? RG.types[t] : null; if (!d) return N.type;
    if (!S.user || !mxMember(S.user, o) || mxIsOperator()) return N.member; const me = role();
    if (r && r.t !== t) return N.type; const side = r ? RG.side(r, o) : 'own'; if (r && !side) return N.gone;
    if (side === 'own' && !RG.applies(d, o)) return N.scheme;
    if (side === 'own' && r && r.fac && !xaSeesFacility(r.fac)) return N.fac;
    if (side === 'own' && r && !r.fac && xaFacilities(S.user, o) !== null && !d.shared) return N.fac;
    if (action === 'view' || action === 'export') return side === 'party' ? (d.partyView && !d.partyView(r) ? N.gone : (d.partyRoles || [HE, QA, BQ, OQ, HQ]).includes(me) ? OK : N.role) : d.view.includes(me) ? OK : N.role;
    if (action === 'create') return side === 'own' && d.prep.includes(me) ? OK : N.role;
    if (action === 'edit') { if (!r || side !== 'own') return N.gone; if (!d.prep.includes(me)) return N.role; return d.edit.includes(r.status) ? OK : N.state; }
    if (action === 'link') return r && side === 'own' && RG.PREP.includes(me) && d.view.includes(me) ? OK : N.role;
    if (action === 'capa') return r && side === 'own' && d.view.includes(me) && RG.PREP.includes(me) ? OK : N.role;
    const s = d.flow.find((x) => x.id === action); if (!s || !r) return N.action;
    if ((s.side || 'own') !== side) return N.role;
    const list = Array.isArray(s.who) ? s.who : s.who === 'review' ? d.review : s.who === 'any' ? d.view : d.prep; if (!list.includes(me)) return N.role;
    if (!s.from.includes(r.status) || (s.when && !s.when(r))) return N.state;
    if (s.other && (r.editedBy === S.user || r.submittedBy === S.user)) return N.self;
    return OK;
  };
  const deny = (c, subject) => { if (c.words) xaWords([c.words]); return v02Fail(c.reason, subject || 'Record'); };
  RG.fail = (words, subject) => { xaWords([words]); return v02Fail(words[0], subject || 'Record'); };

  /* ---------------------------------------------------------------- references to canonical records */
  RG.ing = (id, o) => v02().ingredients.find((i) => i.id === id && i.buyer === o);
  RG.skus = (o) => rsSkuOptions(o);
  // Returns { label, ver, state } where state is ok | draft | expired | hold | stale | missing | unverified
  RG.resolve = function (kind, id, o, seen) {
    const gone = { label: id || '—', ver: '', state: 'missing' }; if (!id) return gone;
    if (kind.startsWith('rec:')) { const r = RG.raw(id), ok = r && kind.slice(4).split(',').includes(r.t) && (r.org === o || partyOf(r).includes(o)); if (!ok) return gone; const st = RG.state(r, seen); return { label: r.id + ' · ' + RG.title(r), ver: r.ver, state: { current: 'ok', draft: 'draft', review: 'draft', returned: 'draft', expired: 'expired', hold: 'hold', stale: 'stale', retired: 'missing', open: 'draft' }[st.code] || 'draft', rec: r }; }
    if (kind === 'sku') { const x = RG.skus(o).find((s) => s.id === id); return x ? { label: x.id + ' · ' + x.name, ver: 1, state: 'ok' } : gone; }
    if (kind === 'ing') { const i = RG.ing(id, o); if (!i) return gone; const p = v02().products.find((x) => x.id === i.source), ds = p?.expiry ? mxDateStatus(p.expiry).code : ''; return { label: i.id + ' · ' + i.name, ver: (i.source || '') + ':' + (p?.version || 1), state: ['expired', 'invalid'].includes(ds) ? 'expired' : i.status === 'Verified' ? 'ok' : 'unverified' }; }
    if (kind === 'fac') { const f = rsFacilities(o).find((x) => x.id === id); return f ? { label: f.id + ' · ' + f.name, ver: 1, state: f.status === 'Active' ? 'ok' : 'hold' } : gone; }
    if (kind === 'org') { const x = v02Org(id); return x && id !== o ? { label: x.name, ver: 1, state: 'ok' } : gone; }
    if (kind === 'member') { const m = mxMembership(id, o); return m ? { label: person(id).name, ver: 1, state: 'ok' } : gone; }
    if (kind === 'training') { const x = (D.training || []).find((y) => y.id === id && (y.org || 'BUY-A') === o); if (!x) return gone; const s = xaTrainingState(x); return { label: x.id + ' · ' + x.title + ' · ' + (x.person || ''), ver: x.expiry || 1, state: s === 'ok' ? 'ok' : s === 'expired' ? 'expired' : 'unverified' }; }
    if (kind === 'app') { const a = rsApp(id); return a && a.buyer === o ? { label: a.id + ' · ' + a.name, ver: 1, state: 'ok' } : gone; }
    if (kind === 'rule') { const x = RG.rule(id); return x ? { label: x.id + ' · ' + T(x.name), ver: 1, state: 'ok' } : gone; }
    return gone;
  };
  const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);
  // Every reference of a record, including the rows of a composition: [{ kind, id, field, soft }]
  RG.refs = function (r) {
    const d = RG.types[r.t], out = []; if (!d) return out;
    for (const f of d.fields) { const v = r.f[f.k]; if (f.type === 'ref' || f.type === 'refs') list(v).forEach((id) => out.push({ kind: f.ref, id, field: f, soft: !!f.soft })); if (f.type === 'rows') list(v).forEach((row) => f.cols.filter((c) => c.type === 'ref').forEach((c) => row[c.k] && out.push({ kind: c.ref, id: row[c.k], field: f, soft: !!c.soft }))); }
    return out;
  };
  RG.dependents = (id) => store().records.filter((r) => r.id !== id && r.status !== 'Retired' && RG.refs(r).some((x) => x.kind.startsWith('rec:') && x.id === id));
  RG.users = (kind, id, o) => store().records.filter((r) => r.org === o && r.status !== 'Retired' && RG.refs(r).some((x) => x.kind === kind && x.id === id));

  /* ---------------------------------------------------------------- state: what a person can rely on today */
  const refKey = (x) => x.kind + '|' + x.id;
  RG.snap = (r) => Object.fromEntries(RG.refs(r).filter((x) => !x.soft).map((x) => [refKey(x), String(RG.resolve(x.kind, x.id, r.org).ver)]));
  RG.stale = function (r, seen = new Set()) {
    if (!r.refv || seen.has(r.id)) return []; const s2 = new Set(seen).add(r.id);
    return RG.refs(r).filter((x) => !x.soft).map((x) => ({ x, now: RG.resolve(x.kind, x.id, r.org, s2) })).filter(({ x, now }) => now.state !== 'ok' || r.refv[refKey(x)] !== String(now.ver)).map(({ x, now }) => ({ id: x.id, label: now.label, state: now.state === 'ok' ? 'changed' : now.state }));
  };
  RG.until = (r) => { const d = RG.types[r.t], own = d.expiry && r.f[d.expiry], ev = (r.evidence || []).map((e) => e.expiry).filter(mxValidDate); return [own, ...ev].filter(mxValidDate).sort()[0] || ''; };
  const HOLD = ['On hold'];
  RG.state = function (r, seen) {
    const d = RG.types[r.t], today = rsToday(); if (r.status === 'Retired') return { code: 'retired' }; if (HOLD.includes(r.status)) return { code: 'hold' };
    if (!d.ok.includes(r.status)) return { code: r.status === 'In review' ? 'review' : r.status === 'Returned' ? 'returned' : r.status === 'Draft' ? 'draft' : 'open' };
    const u = RG.until(r); if (u && u < today) return { code: 'expired', on: u }; const st = RG.stale(r, seen); if (st.length) return { code: 'stale', list: st }; return { code: 'current', until: u };
  };
  RG.current = (r) => !!r && RG.state(r).code === 'current';
  RG.title = (r) => { const d = RG.types[r.t]; return String(d.title ? d.title(r) : r.f[d.fields[0].k] || '') || T(d.name); };

  /* ---------------------------------------------------------------- problems: missing, unknown, conflicting */
  const RSTATE = { draft: ['not accepted yet', 'まだ確認済みではない', 'belum diterima'], expired: ['expired', '期限切れ', 'tamat tempoh'], hold: ['on hold', '保留中', 'ditahan'], stale: ['needs a new review', '再確認が必要', 'perlu semakan baharu'], missing: ['not found', '見つからない', 'tidak ditemui'], unverified: ['not verified', '未確認', 'belum disahkan'], changed: ['changed', '変更あり', 'berubah'] };
  RG.refState = (s) => T(RSTATE[s] || [s, s, s]);
  const empty = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
  RG.problems = function (r) {
    const d = RG.types[r.t], out = [], add = (code, msg, sev = 'block', rule) => out.push({ code, sev, msg, rule });
    for (const f of d.fields) {
      const v = r.f[f.k]; if (f.show && !f.show(r)) continue;
      if (f.req && empty(v)) add('missing:' + f.k, ['Missing: ' + f.label[0], '不足: ' + f.label[1], 'Tiada: ' + f.label[2]]);
      if (f.type === 'select' && v === 'unknown' && f.unknown !== 'ok') add('unknown:' + f.k, ['Unknown: ' + f.label[0] + '. A person must find out.', '不明: ' + f.label[1] + '。人が確認する必要があります。', 'Tidak diketahui: ' + f.label[2] + '. Manusia perlu mendapatkannya.']);
    }
    for (const x of RG.refs(r)) { const n = RG.resolve(x.kind, x.id, r.org); if (n.state !== 'ok' && !x.soft) add('ref:' + x.id, [n.label + ': ' + RSTATE[n.state][0], n.label + '：' + RSTATE[n.state][1], n.label + ': ' + RSTATE[n.state][2]]); }
    if (d.expiry && r.f[d.expiry] && r.f[d.expiry] < rsToday()) add('expired', ['Expired on ' + r.f[d.expiry], '期限切れ: ' + r.f[d.expiry], 'Tamat tempoh pada ' + r.f[d.expiry]]);
    const ev = r.evidence || []; if (d.evidence === 'req' && !ev.length) add('evidence', ['No supporting evidence', '裏付けの証拠がない', 'Tiada bukti sokongan']);
    for (const e of ev) if (!e.expiry && !e.none) add('evidence-unknown', ['Expiry not recorded: ' + e.ref, '期限が未記録: ' + e.ref, 'Tarikh luput belum direkod: ' + e.ref]); else if (e.expiry && e.expiry < rsToday()) add('evidence-expired', ['Expired evidence: ' + e.ref, '期限切れの証拠: ' + e.ref, 'Bukti tamat tempoh: ' + e.ref]);
    if (r.fac && d.schemes !== '*' && !facSchemes(r.org, r.fac).some((s) => d.schemes.includes(s))) add('facility-scheme', ['This facility is not registered for the scheme of this record', 'この施設は、この記録のスキームに登録されていません', 'Fasiliti ini tidak didaftarkan bagi skim rekod ini']);
    const c = RG.capaOf(r); if (c && c.status !== 'Closed') add('capa', ['CAPA ' + c.id + ' is still open', 'CAPA ' + c.id + ' が未完了', 'CAPA ' + c.id + ' masih terbuka']);
    if (d.check) d.check(r, add);
    return out;
  };
  RG.blocks = (r) => RG.problems(r).filter((p) => p.sev === 'block');

  /* ---------------------------------------------------------------- saving */
  const clean = (v) => String(v ?? '').trim().slice(0, 400);
  const BAD = {
    date: (l) => ['Enter a real date (YYYY-MM-DD): ' + l[0], '実在する日付（YYYY-MM-DD）を入力してください: ' + l[1], 'Masukkan tarikh sebenar (YYYY-MM-DD): ' + l[2]], num: (l) => ['Enter a number of zero or more: ' + l[0], '0以上の数を入力してください: ' + l[1], 'Masukkan nombor sifar atau lebih: ' + l[2]],
    opt: (l) => ['Choose a listed value: ' + l[0], '一覧から選んでください: ' + l[1], 'Pilih nilai yang disenaraikan: ' + l[2]], ref: (l) => ['Choose a record of your company and facility: ' + l[0], '自社・自施設の記録を選んでください: ' + l[1], 'Pilih rekod syarikat dan fasiliti anda: ' + l[2]],
    url: (l) => ['Enter an https address: ' + l[0], 'httpsのアドレスを入力してください: ' + l[1], 'Masukkan alamat https: ' + l[2]],
  };
  // Reads one value; returns { v } or { bad: words }
  function value(f, raw, r) {
    const bad = (k) => ({ bad: BAD[k](f.label) });
    if (f.type === 'date') { const v = clean(raw); return !v || mxValidDate(v) ? { v } : bad('date'); }
    if (f.type === 'num') { const v = clean(raw); return v === '' ? { v: '' } : /^\d+(\.\d+)?$/.test(v) ? { v: Number(v) } : bad('num'); }
    if (f.type === 'select') { const v = clean(raw); return !v || f.opts.some((o) => o[0] === v) ? { v } : bad('opt'); }
    if (f.type === 'checks') { const v = [...new Set(list(raw).map(clean))]; return v.every((x) => f.opts.some((o) => o[0] === x)) ? { v } : bad('opt'); }
    if (f.type === 'bool') return { v: raw === true || raw === 'true' };
    if (f.type === 'url') { const v = clean(raw); return !v || /^https:\/\/[\w.-]+(\/|$)/.test(v) ? { v } : bad('url'); }
    if (f.type === 'ref' || f.type === 'refs') { const v = [...new Set(list(raw).map(clean).filter(Boolean))]; if (!v.every((id) => RG.options(f, r).some((o) => o[0] === id))) return bad('ref'); return { v: f.type === 'refs' ? v : v[0] || '' }; }
    if (f.type === 'rows') { const out = []; for (const row of list(raw)) { const o = {}; for (const c of f.cols) { const x = value(c, row[c.k], r); if (x.bad) return x; o[c.k] = x.v; } if (f.cols.some((c) => !empty(o[c.k]) && o[c.k] !== false)) out.push(o); } return { v: out }; }
    return { v: clean(raw) };
  }
  // Choices a person may pick: own company, permitted facilities, matching facility when the field asks for it.
  RG.options = function (f, r) {
    const o = r.org, sees = (fac) => !fac || xaSeesFacility(fac, S.user, o), k = f.ref || '';
    let out = [];
    if (k.startsWith('rec:')) out = store().records.filter((x) => (x.org === o || (f.party && partyOf(x).includes(o))) && k.slice(4).split(',').includes(x.t) && x.id !== r.id && x.status !== 'Retired' && RG.can('view', x.t, x).ok && (!f.sameFac || !r.fac || !x.fac || x.fac === r.fac) && (!f.pick || f.pick(x, r))).map((x) => [x.id, x.id + ' · ' + RG.title(x)]);
    else if (k === 'sku') out = RG.skus(o).map((x) => [x.id, x.id + ' · ' + x.name]); else if (k === 'ing') out = v02().ingredients.filter((i) => i.buyer === o).map((i) => [i.id, i.id + ' · ' + i.name]);
    else if (k === 'fac') out = rsFacilities(o).filter((x) => x.status === 'Active' && sees(x.id)).map((x) => [x.id, x.id + ' · ' + x.name]); else if (k === 'org') out = v02().orgs.filter((x) => x.id !== o && (!f.kinds || f.kinds.includes(mxOrgKind(x.id)))).map((x) => [x.id, x.name]);
    else if (k === 'member') out = mxT().memberships.filter((m) => m.organizationId === o && m.status === 'active').map((m) => [m.userId, person(m.userId).name]); else if (k === 'training') out = (D.training || []).filter((x) => (x.org || 'BUY-A') === o).map((x) => [x.id, x.id + ' · ' + x.title + ' · ' + (x.person || '')]);
    else if (k === 'app') out = v02().applications.filter((a) => a.buyer === o && sees(a.facility)).map((a) => [a.id, a.id + ' · ' + a.name]); else if (k === 'rule') out = RG.rules.map((x) => [x.id, x.id + ' · ' + T(x.name)]);
    return out;
  };
  const log = (RG.log = (r, event, detail) => { r.hist.unshift({ at: rsNow(), by: S.user, role: role(), org: org(), event, ver: r.ver, detail: detail || '' }); r.at = rsNow(); v02Audit('RG_' + event, r.id, RG.types[r.t].name[0] + ' v' + r.ver + (detail ? ': ' + detail : '')); });
  const keep = (r) => { r.vers = r.vers || []; if (!r.vers.some((x) => x.ver === r.ver)) r.vers.push({ ver: r.ver, f: JSON.parse(JSON.stringify(r.f)), evidence: JSON.parse(JSON.stringify(r.evidence || [])), at: rsNow(), by: S.user }); };
  const refused = (words, subject) => (RG.fail(words, subject), false);
  /* Creates (id empty) or changes a record. Nothing is stored when a value is refused. */
  RG.save = function (t, id, input) {
    const cur = id ? RG.raw(id) : null; if (id && !cur) return deny(N.gone, id); const c = RG.can(cur ? 'edit' : 'create', t, cur); if (!c.ok) return deny(c, id || t);
    const d = RG.types[t], o = org(), next = { id: cur?.id || '', t, org: o, f: { ...(cur?.f || {}) }, fac: cur?.fac || '', evidence: cur?.evidence || [] };
    if (input.base !== undefined && cur && String(input.base) !== RG.mark(cur)) return refused(['This record was changed by someone else. Open it again.', '他の人がこの記録を変更しました。開き直してください。', 'Rekod ini telah diubah oleh orang lain. Buka semula.'], id);
    if (d.fac !== 'none') { const fac = clean(input.fac ?? next.fac), F = rsFacilities(o).find((x) => x.id === fac); if (fac && (!F || (F.status !== 'Active' && fac !== cur?.fac))) return refused(BAD.ref(['Facility', '施設', 'Fasiliti']), fac); if (fac && !xaSeesFacility(fac)) return deny(N.fac, fac); if (!fac && d.fac !== 'opt') return refused(['Choose the facility.', '施設を選んでください。', 'Pilih fasiliti.'], t); if (!fac && xaFacilities(S.user, o) !== null) return deny(N.fac, t); next.fac = fac; }
    for (const f of d.fields) { if (!input.f || !(f.k in input.f)) continue; if (d.stepped.has(f.k)) return refused(['Use the step on the record to enter: ' + f.label[0], '記録の手順から入力してください: ' + f.label[1], 'Gunakan langkah pada rekod untuk memasukkan: ' + f.label[2]], id || t); const x = value(f, input.f[f.k], next); if (x.bad) return refused(x.bad, id || t); next.f[f.k] = x.v; }
    const first = d.fields[0]; if (empty(next.f[first.k])) return refused(['Enter: ' + first.label[0], '入力してください: ' + first.label[1], 'Masukkan: ' + first.label[2]], id || t);
    if (input.evidence) { const ev = []; for (const e of input.evidence) { const ref = clean(e.ref); if (!ref) continue; const exp = clean(e.expiry); if (exp && !mxValidDate(exp)) return refused(BAD.date(['evidence expiry', '証拠の期限', 'tarikh luput bukti']), ref); if (exp && e.none) return refused(['Enter an expiry or tick that none is stated, not both.', '期限を入力するか「記載なし」を選んでください。両方はできません。', 'Masukkan tarikh luput atau tandakan tiada, bukan kedua-duanya.'], ref); if (ev.some((x) => x.ref === ref)) return refused(['The same evidence is listed twice.', '同じ証拠が2回あります。', 'Bukti yang sama disenaraikan dua kali.'], ref); ev.push({ ref, expiry: exp, none: !exp && !!e.none }); } next.evidence = ev; }
    if (d.key) { const k = d.key(next), dup = k && store().records.find((x) => x.t === t && x.org === o && x.id !== next.id && x.status !== 'Retired' && d.key(x) === k); if (dup) return refused(['This already exists as ' + dup.id + '. Open that record instead.', 'すでに ' + dup.id + ' として登録されています。その記録を開いてください。', 'Ini sudah wujud sebagai ' + dup.id + '. Buka rekod itu.'], dup.id); }
    const g = d.guard && d.guard(next, cur); if (g) return refused(g, id || t);
    if (cur && JSON.stringify([cur.f, cur.fac, cur.evidence]) === JSON.stringify([next.f, next.fac, next.evidence])) { toast(L('No changes to save', '変更はありません')); return cur.id; }
    let r = cur;
    if (!r) { r = { id: nextId(d.prefix), t, org: o, status: d.start, ver: 1, hist: [], vers: [], by: S.user }; store().records.push(r); }
    else if (d.ok.includes(r.status) || r.status === 'On hold') { keep(r); r.ver++; r.status = d.start; delete r.refv; }
    Object.assign(r, { f: next.f, fac: next.fac, evidence: next.evidence, editedBy: S.user }); delete r.submittedBy; if (cur) r.rev = (r.rev || 0) + 1; log(r, cur ? 'SAVED' : 'CREATED', RG.title(r)); if (d.saved) d.saved(r); RG.touched(r); persist(); S.rgId = r.id; S.rgEdit = false; toast(L('Saved', '保存しました')); render(); return r.id;
  };
  /* One step of the life cycle. */
  RG.act = function (id, action, input = {}) {
    const r = RG.raw(id); if (!r) return deny(N.gone, id); const c = RG.can(action, r.t, r); if (!c.ok) return deny(c, id); const d = RG.types[r.t], s = d.flow.find((x) => x.id === action), why = clean(input.reason);
    if (input.base !== undefined && String(input.base) !== RG.mark(r)) return refused(['This record was changed by someone else. Open it again.', '他の人がこの記録を変更しました。開き直してください。', 'Rekod ini telah diubah oleh orang lain. Buka semula.'], id);
    if (s.reason && why.length < 3) return refused(['Write a reason.', '理由を入力してください。', 'Tulis sebab.'], id);
    const set = {}; for (const k of s.set || []) { const f = d.field[k], x = value(f, input.f?.[k] ?? r.f[k], r); if (x.bad) return refused(x.bad, id); if (f.need !== false && empty(x.v) && !(f.show && !f.show({ ...r, f: { ...r.f, ...set } }))) return refused(['Enter: ' + f.label[0], '入力してください: ' + f.label[1], 'Masukkan: ' + f.label[2]], id); set[k] = x.v; }
    const test = { ...r, f: { ...r.f, ...set } };
    if (s.ready) { const b = RG.blocks(test); if (b.length) { const p = b.slice(0, 4).map((x) => x.msg); return refused(['Resolve first: ' + p.map((m) => m[0]).join('; '), '先に解決してください: ' + p.map((m) => m[1]).join('、'), 'Selesaikan dahulu: ' + p.map((m) => m[2]).join('; ')], id); } }
    const g = s.guard && s.guard(test, input); if (g) return refused(g, id);
    Object.assign(r.f, set); if (s.bump) { keep(r); r.ver++; } r.status = typeof s.to === 'function' ? s.to(r) : s.to; if (action === 'submit') r.submittedBy = S.user;
    if (s.accept) { r.refv = RG.snap(r); r.reviewed = { by: S.user, at: rsNow(), ver: r.ver }; keep(r); }
    log(r, s.event || action.toUpperCase(), why); if (s.done) s.done(r, input); RG.touched(r); persist(); toast(T(ST[r.status] || [r.status, r.status, r.status])); render(); return true;
  };
  RG.mark = (r) => r.ver + '/' + r.status + '/' + (r.rev || 0);
  // Applications that use the record go back to preparation when it changes (approvals are bound to versions).
  RG.touched = function (r) { for (const a of v02().applications.filter((x) => x.buyer === r.org && (x.rg || []).includes(r.id))) if (['Approved for filing', 'In internal review'].includes(a.internalStage)) rsTouch(a, r.id); else if (a.internalStage === 'Filed (external)') { a.changesAfterFiling = a.changesAfterFiling || []; const what = r.id + ' · ' + RG.title(r); if (!a.changesAfterFiling.some((c) => c.what === what)) { a.changesAfterFiling.push({ at: rsNow(), by: S.user, what }); rsLog(a, 'CHANGE_AFTER_FILING', what); } } };

  /* ---------------------------------------------------------------- lists and trace, always filtered by permission */
  RG.list = function (t) { return store().records.filter((r) => (!t || r.t === t) && RG.can('view', r.t, r).ok); };
  RG.get = function (id) { const r = RG.raw(id); return r && RG.can('view', r.t, r).ok ? r : null; };
  RG.trace = function (id, dir, seen = new Set()) {
    const r = RG.raw(id); if (!r || seen.has(id) || !RG.can('view', r.t, r).ok) return []; const s = new Set(seen).add(id);
    if (dir === 'up') return RG.refs(r).map((x) => { const n = RG.resolve(x.kind, x.id, r.org); return { id: x.id, label: n.label, state: n.state, kind: x.kind, next: x.kind.startsWith('rec:') ? RG.trace(x.id, dir, s) : [] }; });
    return RG.dependents(id).filter((x) => x.org === r.org && RG.can('view', x.t, x).ok).map((x) => ({ id: x.id, label: x.id + ' · ' + RG.title(x), state: RG.resolve('rec:' + x.t, x.id, x.org).state, kind: 'rec:' + x.t, next: RG.trace(x.id, dir, s) }));
  };
  // Parent chain without a loop. next(r) returns the parent IDs of a record.
  RG.loops = function (r, next) { const todo = [...next(r)], seen = new Set(); while (todo.length) { const id = todo.pop(); if (id === r.id && r.id) return true; if (seen.has(id)) continue; seen.add(id); const x = RG.raw(id); if (x) todo.push(...next(x)); } return false; };

  /* ---------------------------------------------------------------- CAPA: one open case per record */
  RG.capaOf = (r) => (r.capa && (D.capas || []).find((c) => c.id === r.capa)) || null;
  RG.capa = function (id, text) {
    const r = RG.raw(id); if (!r) return deny(N.gone, id); const c = RG.can('capa', r.t, r); if (!c.ok) return deny(c, id); const open = RG.capaOf(r); if (open && open.status !== 'Closed') return open.id;
    const what = clean(text) || RG.title(r); let n = 200 + (D.capas || []).length + 1; while (D.capas.some((x) => x.id === 'CAPA-' + n)) n++; const cid = 'CAPA-' + n;
    D.capas.push({ id: cid, title: what, ja: what, severity: 'High', owner: mxOwnerFor(r.org), status: 'Open', deadline: '', evidence: '', source: r.id, org: r.org, facility: r.fac || '', rootCause: '', actionPlan: '', effectiveness: '', verifiedBy: '' });
    r.capa = cid; r.capas = (r.capas || []).concat(cid); log(r, 'CAPA_OPENED', cid + ' · ' + what); persist(); render(); return cid;
  };

  /* ---------------------------------------------------------------- export: only what this person may see */
  RG.rows = function (t) { const d = RG.types[t], c = RG.can('export', t); if (!c.ok) return { denied: c, rows: [] }; const show = (f, v) => (f.type === 'rows' ? list(v).map((x) => f.cols.map((k) => x[k.k]).join(' ')).join(' | ') : list(v).join(' | ')); return { rows: [['ID', 'Version', 'State', 'Facility', ...d.fields.map((f) => f.label[0])], ...RG.list(t).filter((r) => r.org === org()).map((r) => [r.id, r.ver, RG.state(r).code, r.fac, ...d.fields.map((f) => show(f, r.f[f.k]))])] }; };
  RG.export = function (t) {
    if (!RG.types[t]) return deny(N.type, String(t)); const x = RG.rows(t); if (x.denied) return deny(x.denied, t);
    const safe = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }, csv = '\ufeff' + x.rows.map((r) => r.map(safe).join(',')).join('\r\n'), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'meranti-demo-' + t + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); v02Audit('RG_EXPORTED', t, x.rows.length - 1 + ' record(s)'); persist(); return x.rows.length - 1;
  };
})();
