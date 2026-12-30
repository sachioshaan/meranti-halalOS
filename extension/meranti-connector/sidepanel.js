/* MERANTI Connector PoC — side panel. The package is provided explicitly by the user (file picker); the panel never
   reads MERANTI's storage or any page other than the mock portal (through the service worker and content script). */
(() => {
  const $ = (id) => document.getElementById(id), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pill = (s) => `<span class="st ${['Ready', 'Already Matched', 'Success', 'Verified'].includes(s) ? 'ok' : ['Blocked', 'Failed', 'Mismatch', 'Missing in Portal'].includes(s) ? 'bad' : 'warn'}">${esc(s)}</span>`;
  let pkg = null, preview = null;
  const send = (m) => chrome.runtime.sendMessage(m);
  async function tabs() { const r = await send({ type: 'tabs' }); $('tab').innerHTML = (r.tabs || []).map((t) => `<option value="${t.id}">${esc(t.title || t.url)}</option>`).join('') || '<option value="">No mock portal tab open</option>'; upd(); }
  function upd() { $('read').disabled = !(pkg && $('tab').value); $('fill').disabled = !(preview && $('confirm').checked && sel().length); }
  function sel() { return [...document.querySelectorAll('input[data-id]:checked')].map((x) => ({ id: x.dataset.id, overwrite: x.dataset.ow === '1' })); }
  $('pkg').addEventListener('change', async (e) => {
    pkg = null; preview = null; $('preview-sec').hidden = true; $('result-sec').hidden = true; const f = e.target.files[0]; if (!f) return upd();
    if (f.size > MerantiConnector.PKG.maxBytes) { $('pkg-status').innerHTML = '<span class="err">Package too large</span>'; return upd(); }
    let obj; try { obj = JSON.parse(await f.text()); } catch (x) { $('pkg-status').innerHTML = '<span class="err">Not valid JSON</span>'; return upd(); }
    const v = MerantiConnector.validatePackage(obj);
    if (!v.ok || !obj.approval || !Array.isArray(obj.approval.selected)) { $('pkg-status').innerHTML = '<span class="err">Package rejected: ' + esc((v.errors.length ? v.errors : ['No MERANTI approval in the package']).join('; ')) + '</span>'; return upd(); }
    pkg = obj; $('pkg-status').innerHTML = `${pill('Ready')} ${esc(pkg.packageId)} · ${esc(pkg.application.id)} v${esc(pkg.application.version)} · form ${esc(pkg.target.formVersion)} · approved by ${esc(pkg.approval.by)} (${pkg.approval.selected.length} fields)`; upd();
  });
  $('refresh').addEventListener('click', tabs); $('tab').addEventListener('change', upd); $('confirm').addEventListener('change', upd);
  $('preview').addEventListener('change', upd);
  $('read').addEventListener('click', async () => {
    const r = await send({ type: 'preview', tabId: Number($('tab').value), pkg }); if (!r || !r.ok) { $('preview').innerHTML = '<p class="err">' + esc(r?.error || 'No answer') + '</p>'; $('preview-sec').hidden = false; return; }
    preview = r.preview; const approved = new Set(pkg.approval.selected);
    $('preview').innerHTML = `<p>Form ${esc(r.detect.formVersion)} · ${esc(r.detect.system)} (simulated)</p><table><tr><th></th><th>Field</th><th>Proposed</th><th>Portal now</th><th>State</th></tr>${preview.map((p) => { const can = approved.has(p.id) && ['Ready', 'Different Value', 'Requires Review', 'Missing in Portal'].includes(p.state); return `<tr><td>${can ? `<input type="checkbox" data-id="${esc(p.id)}" data-ow="${p.state === 'Different Value' ? 1 : 0}" ${p.state === 'Ready' ? 'checked' : ''} aria-label="Transfer ${esc(p.label)}">` : ''}</td><td>${esc(p.label)}</td><td>${esc(p.proposed ?? '—')}</td><td>${esc(p.current ?? '—')}</td><td>${pill(p.state)}${p.reason ? '<br><small>' + esc(p.reason) + '</small>' : ''}</td></tr>`; }).join('')}</table>`;
    $('preview-sec').hidden = false; $('confirm').checked = false; upd();
  });
  $('fill').addEventListener('click', async () => {
    const r = await send({ type: 'apply', tabId: Number($('tab').value), pkg, approved: sel(), confirmed: $('confirm').checked });
    $('result-sec').hidden = false; if (!r || !r.ok) { $('result').innerHTML = '<p class="err">' + esc(r?.error || 'No answer') + '</p>'; return; }
    const c = r.report.counts; $('result').innerHTML = `<p>${c.verified} verified · ${c.failed} failed · ${c.skipped} skipped · ${c.alreadyMatched} already matched · ${c.blocked} blocked · ${c.mismatch} mismatch</p><table>${r.results.filter((x) => x.outcome !== 'Skipped' || x.reason !== 'Not selected').map((x) => `<tr><td>${esc(x.label)}</td><td>${pill(x.outcome)} ${x.verification ? pill(x.verification) : ''}${x.reason ? '<br><small>' + esc(x.reason) + '</small>' : ''}</td></tr>`).join('')}</table><p class="note">Use “Save draft” on the mock form’s Review page. Nothing was submitted.</p>`;
    $('confirm').checked = false; upd();
  });
  tabs();
})();
