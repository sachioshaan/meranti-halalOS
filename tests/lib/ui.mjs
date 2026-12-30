// Browser helper for the journey tests. Everything here clicks and types like a person: no application function is
// called and no state is written. `ev` is used by the tests for read-only assertions.
import * as pw from 'playwright';
export const BASE = process.env.BASE || 'http://localhost:8096/';
export const BROWSER = process.env.BROWSER || 'chromium';
export async function openUi({ width = 1440, height = 900 } = {}) {
  const opts = process.env.CHANNEL ? { channel: process.env.CHANNEL } : {};
  const browser = await pw[BROWSER].launch(opts), ctx = await browser.newContext({ viewport: { width, height }, acceptDownloads: true }), page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(7000); page.on('pageerror', (e) => errors.push(e.message)); page.on('dialog', (d) => d.accept()); await page.goto(BASE);
  const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const LIVE = 'main button:visible:not([disabled]), .modal button:visible:not([disabled]), [role=dialog] button:visible:not([disabled]), .register button:visible:not([disabled])';
  const ui = {
    browser, page, errors, ev: (f, a) => page.evaluate(f, a),
    async explore() { const e = page.locator('button', { hasText: 'Explore existing sample Dashboard' }); if (await e.count()) await e.first().click(); },
    async signIn(user) { await page.selectOption('#login-person', user); await page.click('button:has-text("Enter demo workspace")'); await ui.explore(); },
    async as(user) { const s = page.locator('#ml-demo-identity'); if (!(await s.isVisible())) await page.locator('summary', { hasText: 'Demo controls' }).first().click(); await s.selectOption(user); await ui.explore(); },
    async nav(group, item) {
      const menu = page.locator('button', { hasText: /^\s*Menu\s*$/ }); if (await menu.count() && await menu.first().isVisible() && !(await page.locator('aside.mx-open').count())) await menu.first().click();
      const it = page.locator('aside button').filter({ hasText: new RegExp('^\\s*' + esc(item) + '\\s*$') }).first();
      if (!(await it.count()) || !(await it.isVisible())) await page.locator('aside button').filter({ hasText: new RegExp('^\\s*' + esc(group)) }).first().click();
      await it.click();
    },
    async btn(text, n = 0) { await page.locator(LIVE).filter({ hasText: text }).nth(n).click(); },
    has: async (text) => (await page.locator(LIVE).filter({ hasText: text }).count()) > 0,
    fill: (id, v) => page.fill('#' + id, v), pick: (id, v) => page.selectOption('#' + id, v),
    async openForm(text) { const s = page.locator('details:not([open]) > summary', { hasText: text }); if (await s.count()) await s.first().click(); },
    text: async (sel = 'main') => (await page.locator(sel).first().innerText()), sees: async (t, sel) => t instanceof RegExp ? t.test(await ui.text(sel)) : (await ui.text(sel)).includes(t),
    toast: () => page.evaluate(() => S.toast || ''),
    // The app moves the focus a moment after it draws the screen: wait for that, then report whether it is there.
    focused: (id) => page.waitForFunction((x) => document.activeElement?.id === x, id, { timeout: 3000 }).then(() => true, () => false),
    async reload() { await page.reload(); await page.waitForSelector('main'); },
    async dump(name = '') { console.log('---- ' + name + ' toast=' + (await ui.toast()) + '\n' + (await page.evaluate(() => [...document.querySelectorAll('h1,main h2,main h3,main button,main select,main input,main textarea,main summary,.modal button,[role=dialog] button')].filter((e) => e.getClientRects().length).map((e) => e.tagName + (e.id ? '#' + e.id : '') + ' ' + (e.tagName === 'SELECT' ? '[' + e.value + '] ' + [...e.options].map((o) => o.text).join(' ; ').slice(0, 150) : (e.innerText || e.getAttribute('aria-label') || e.value || '').slice(0, 90)).replace(/\n/g, '|') + (e.disabled ? ' [disabled]' : '')).join('\n')))); },
  };
  return ui;
}
