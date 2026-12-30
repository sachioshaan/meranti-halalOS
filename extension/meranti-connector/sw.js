/* MERANTI Connector PoC — service worker. Relays side-panel requests to the content script of a mock-portal tab
   after validating the sender, the target tab URL, the message type and the transfer package. Keeps no data:
   no storage, no cookies, no network. */
importScripts('fieldmaps.js', 'adapter.js');
const ALLOWED = [/^http:\/\/localhost(:\d+)?\/mock-portal\//, /^http:\/\/127\.0\.0\.1(:\d+)?\/mock-portal\//];
const TYPES = ['detect', 'preview', 'apply'];
const PANEL = chrome.runtime.getURL('sidepanel.html');
chrome.runtime.onInstalled.addListener(() => { chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {}); });
async function mockTabs() { const tabs = await chrome.tabs.query({ url: ['http://localhost/mock-portal/*', 'http://127.0.0.1/mock-portal/*'] }); return tabs.filter((t) => ALLOWED.some((r) => r.test(t.url || ''))); }
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  (async () => {
    if (sender.id !== chrome.runtime.id || !String(sender.url || '').startsWith(PANEL)) return { ok: false, error: 'Rejected: messages are accepted only from this extension’s side panel' };
    if (!msg || typeof msg !== 'object') return { ok: false, error: 'Malformed message' };
    if (msg.type === 'tabs') return { ok: true, tabs: (await mockTabs()).map((t) => ({ id: t.id, title: t.title, url: t.url })) };
    if (!TYPES.includes(msg.type)) return { ok: false, error: 'Unknown message type' };
    const tab = (await mockTabs()).find((t) => t.id === msg.tabId); if (!tab) return { ok: false, error: 'Target tab is not the mock portal (or was closed)' };
    if (msg.type !== 'detect') { const v = MerantiConnector.validatePackage(msg.pkg); if (!v.ok) return { ok: false, error: 'Package rejected: ' + v.errors.join('; ') }; }
    if (msg.type === 'apply' && (!Array.isArray(msg.approved) || !msg.confirmed)) return { ok: false, error: 'Explicit confirmation of the selected fields is required' };
    try { return await chrome.tabs.sendMessage(tab.id, { type: msg.type, pkg: msg.pkg, approved: msg.approved }); }
    catch (e) { return { ok: false, error: 'The mock portal tab did not answer (reloaded or closed?): ' + (e.message || e) }; }
  })().then(reply);
  return true;
});
