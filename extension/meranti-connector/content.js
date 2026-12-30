/* MERANTI Connector PoC — content script for the MOCK MYeHALAL training form only (see host permissions).
   Reads and writes the form DOM through the shared adapter. Never reads cookies, storage, credentials or other pages. */
(() => {
  const root = () => document.getElementById('mock-portal');
  document.documentElement.dataset.merantiConnectorPoc = 'active';
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (sender.id !== chrome.runtime.id || sender.tab) return false; // only from this extension's service worker
    (async () => {
      const r = root(); if (!r) return { ok: false, error: 'No mock portal form on this page' };
      const a = new MerantiConnector.MockPortalAdapter(r), det = await a.detectPage();
      if (!det.supported) return { ok: false, error: 'This page is not the simulated mock form', detect: det };
      if (msg.type === 'detect') return { ok: true, detect: det };
      const v = MerantiConnector.validatePackage(msg.pkg); if (!v.ok) return { ok: false, error: 'Package rejected: ' + v.errors.join('; ') };
      const maps = await a.mapFields(msg.pkg), pv = await a.previewChanges(maps);
      if (msg.type === 'preview') return { ok: true, detect: det, preview: pv };
      const allowed = new Set((msg.pkg.approval?.selected) || []), approved = (msg.approved || []).filter((x) => allowed.has(x.id));
      const res = await a.applyApprovedFields(approved); const ver = await a.verifyAppliedFields(res);
      return { ok: true, detect: det, results: ver, report: await a.report() };
    })().then(reply, (e) => reply({ ok: false, error: String(e && e.message || e) }));
    return true;
  });
})();
