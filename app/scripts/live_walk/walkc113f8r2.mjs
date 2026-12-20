// c113f8r2: one-row walks (no product change) for REQ-110 and REQ-111 on a generated MVP App, and REQ-102 on the Inspire App.
// Usage: --row 110|111 --genapp <generated App URL>   |   --row 102 --session <finished run id> [--uc <title>]
//  110: the left nav (avatar menu items) lists no Feedback or Report an issue; Settings holds both.
//  111: the use case title sits in the header between the brand ("Databricks Inspire Use Case Hub") and Ask Genie (the Genie mode button).
//  102: the Measure choices name each way to say how value is measured: cost of a lost opportunity, an equation, a figure from the data, a fixed cost, a text box.
import { checks, main } from './rowwalk.mjs';
const row = (() => { const i = process.argv.indexOf('--row'); return i >= 0 ? process.argv[i + 1] : ''; })();
const ev = (k, v) => console.log('EVID', row, k, JSON.stringify(v).slice(0, 700));
const seen = {};
const box = (page, sel) => page.locator(sel).first().boundingBox().catch(() => null);

const SPECS = {
  110: {
    id: 'REQ-110', title: 'Generated MVP App: Feedback and Report an issue sit in Settings, not the left nav', needs: ['genapp'], route: () => '/',
    async steps(page, a) {
      await page.goto(a.genapp, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(8000);
      seen.nav = (await page.locator('nav, aside:not(.genie), .rail, [role=navigation]').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ');
      await page.locator('.top .av-b, .top [data-avatar-menu] button').first().click(); await page.waitForTimeout(800);
      seen.menu = (await page.locator('.av-menu').first().innerText().catch(() => '')).replace(/\s+/g, ' '); ev('menu', seen.menu);
      await page.locator('.av-menu').getByText(/^Settings$/).first().click(); await page.waitForTimeout(3000);
      seen.settings = (await page.locator('main').first().innerText().catch(() => '')).replace(/\s+/g, ' '); ev('settings', seen.settings.slice(0, 500));
    },
    async expect() {
      const c = checks(); const gone = /feedback|report an issue/i;
      c.ok(!gone.test(seen.nav || ''), `Feedback or Report an issue still in the nav: ${seen.nav}`);
      c.ok(!gone.test(seen.menu || ''), `Feedback or Report an issue still in the avatar menu: ${seen.menu}`);
      c.ok(/feedback/i.test(seen.settings || ''), `Settings has no Feedback: ${(seen.settings || '').slice(0, 300)}`);
      c.ok(/report an issue/i.test(seen.settings || ''), `Settings has no Report an issue: ${(seen.settings || '').slice(0, 300)}`);
      return c.failures;
    },
  },
  111: {
    id: 'REQ-111', title: 'Generated MVP App header: use case title between the brand and Ask Genie', needs: ['genapp'], route: () => '/',
    async steps(page, a) {
      await page.goto(a.genapp, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(8000);
      seen.header = (await page.locator('header.top').first().innerText().catch(() => '')).replace(/\s+/g, ' '); ev('header', seen.header);
      seen.brand = await box(page, 'header.top .mark'); seen.genie = await box(page, 'header.top [data-mode="genie"]');
      seen.sw = await box(page, 'header.top [data-switcher], header.top .switcher, header.top .sw-b');
      seen.h1 = await box(page, 'h1'); seen.h1text = (await page.locator('h1').first().innerText().catch(() => '')).trim();
      seen.markText = (await page.locator('header.top .mark').first().innerText().catch(() => '')).trim();
      ev('boxes', { brand: seen.brand, switcher: seen.sw, genie: seen.genie, h1: seen.h1, h1text: seen.h1text, markText: seen.markText });
    },
    async expect() {
      const c = checks();
      if (!c.ok(seen.brand && seen.genie, `brand or Genie box missing in the header: ${seen.header}`)) return c.failures;
      c.ok(/Databricks Inspire Use Case Hub/.test(seen.markText), `the header brand reads "${seen.markText}"`);
      const inHeader = seen.h1text && seen.header.includes(seen.h1text.slice(0, 30));
      const t = inHeader ? (seen.sw || seen.h1) : null;
      c.ok(inHeader, `the use case title "${seen.h1text}" is not in the header text: ${seen.header}`);
      if (t) { const mid = t.x + t.width / 2; c.ok(mid > seen.brand.x + seen.brand.width && mid < seen.genie.x, `title centre ${Math.round(mid)} is not between brand end ${Math.round(seen.brand.x + seen.brand.width)} and Genie start ${Math.round(seen.genie.x)}`); }
      return c.failures;
    },
  },
  102: {
    id: 'REQ-102', title: 'Measure: the business says how it measures value (lost opportunity cost, equation, data figure, fixed cost, text box)', needs: ['session'], route: (a) => `/#/review/${a.session}`,
    async steps(page, a) {
      await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
      const r = a.uc ? page.locator('tr,li,div').filter({ hasText: a.uc }).last() : page;
      await r.getByRole('button', { name: /^(Re)?build MVP/i }).first().click({ timeout: 20000 });
      const dlg = page.locator('[role=dialog]'); await dlg.waitFor({ state: 'visible', timeout: 30000 });
      const adv = dlg.getByText(/^Advanced/).first(); if (await adv.count()) await adv.click().catch(() => {});
      seen.texts = [];
      for (let i = 0; i < 12; i++) {
        await page.waitForTimeout(1200);
        const edit = dlg.getByRole('button', { name: /^Edit$/ }); if (await edit.count()) await edit.first().click().catch(() => {});
        seen.texts.push((await dlg.innerText().catch(() => '')).replace(/\s+/g, ' '));
        if (/lost|equation/i.test(seen.texts.at(-1)) && /fixed/i.test(seen.texts.at(-1))) break;
        const next = dlg.getByRole('button', { name: /^(Next|Continue)/ }); if (!(await next.count())) break;
        await next.first().click().catch(() => {});
      }
      seen.all = seen.texts.join(' || '); ev('dialogTexts', seen.all.slice(0, 600));
    },
    async expect() {
      const c = checks(); const t = seen.all || '';
      c.ok(/lost|cost of losing/i.test(t), 'no "cost of losing the opportunity" choice seen');
      c.ok(/equation|formula/i.test(t), 'no equation choice seen');
      c.ok(/column|from the data|figure/i.test(t), 'no figure-from-the-data choice seen');
      c.ok(/fixed/i.test(t), 'no fixed cost choice seen');
      c.ok(/describe|in your own words|type|vibe/i.test(t), 'no free-text box seen');
      return c.failures;
    },
  },
};
export const spec = SPECS[row] || { id: 'REQ-C113F8R2', title: 'unknown --row', needs: [], route: () => '/', async steps() {}, async expect() { return [`--row must be 102, 110 or 111, got ${row}`]; } };
main(spec, import.meta.url);
