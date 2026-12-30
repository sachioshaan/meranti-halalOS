// Standalone mock portal page. ?form=v1|v2 selects the mock form version.
(function () {
  const q = new URLSearchParams(location.search), v = MerantiConnectorMaps.FORMS[q.get('form')] ? q.get('form') : 'v1', root = document.getElementById('mock-portal');
  document.getElementById('mp-ver').textContent = v;
  const sw = document.getElementById('mp-switch'); sw.href = '?form=' + (v === 'v1' ? 'v2' : 'v1'); sw.textContent = 'switch to ' + (v === 'v1' ? 'v2' : 'v1');
  document.getElementById('mp-reset').addEventListener('click', () => { MockPortal.reset('mock-portal', localStorage); MockPortal.mount(root, { key: 'mock-portal', version: v }); });
  MockPortal.mount(root, { key: 'mock-portal', version: v });
})();
