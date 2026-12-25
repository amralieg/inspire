// REQ-661: "generate doc is not a button, why" - Strategy Docs on every use case card is a real, enabled button styled like Build MVP.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const TOTALS = { run: { totals: [], n: 6, n_calculated: 0, n_estimated: 0, n_none: 6, by_verb: [] }, use_cases: {} };
function mount(app) {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
  app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
  app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
  app.get('/api/inspire/implement/usecase-assets', (_req, res) => res.json({ use_cases: {} }));
}

test('REQ-661: every row has Strategy Docs as an enabled <button> (must-fail: link or text span), and clicking it does not open the reader (must-keep)', async () => {
  const ui = await openUi('results', REVIEW_STATE, '', { mount });
  const page = ui.page;
  await page.setViewportSize({ width: 1440, height: 900 });
  const rows = page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]');
  await rows.nth(1).waitFor({ timeout: 15000 });
  const n = await rows.count();
  assert.ok(n >= 2, 'several rows render');
  for (let i = 0; i < n; i++) {
    const info = await rows.nth(i).evaluate((e) => {
      const hit = [...e.querySelectorAll('*')].filter((x) => /^(Update )?Strategy Docs$/.test(x.textContent.trim()) && !x.querySelector('button'));
      const b = hit[0]?.closest('button');
      return { found: hit.length > 0, tag: b ? b.tagName : hit[0]?.tagName, disabled: b ? b.disabled : null, inAnchor: Boolean(hit[0]?.closest('a')), role: b?.getAttribute('role') };
    });
    assert.ok(info.found, `row ${i}: Strategy Docs control exists`);
    assert.equal(info.tag, 'BUTTON', `row ${i}: Strategy Docs is a real button, got ${info.tag}`);
    assert.equal(info.inAnchor, false, `row ${i}: Strategy Docs is not a link`);
    assert.equal(info.disabled, false, `row ${i}: Strategy Docs is enabled`);
  }
  const before = await page.locator('[data-review-reader]').count();
  await rows.nth(0).getByRole('button', { name: /Strategy Docs/ }).click();
  const dlg = page.getByRole('dialog');
  await dlg.first().waitFor({ timeout: 5000 });
  assert.match(await dlg.first().innerText(), /doc/i, 'the button opens the docs dialog');
  assert.equal(await page.locator('[data-review-reader]').count(), before, 'clicking Strategy Docs does not open the row reader');
  await page.close();
});

test('REQ-661: on every row Strategy Docs is drawn as a button like Build MVP, with a border and the same height, not as a bare text link (must-fail: link styling on rows without asset links)', async () => {
  const ui = await openUi('results', REVIEW_STATE, '', { mount });
  const page = ui.page;
  await page.setViewportSize({ width: 1440, height: 900 });
  const rows = page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]');
  await rows.nth(1).waitFor({ timeout: 15000 });
  const n = await rows.count();
  for (let i = 0; i < n; i++) {
    const m = await rows.nth(i).evaluate((e) => {
      const btns = [...e.querySelectorAll('button')];
      const docs = btns.find((b) => /^(Update )?Strategy Docs$/.test(b.textContent.trim()));
      const build = btns.find((b) => /MVP/.test(b.textContent));
      const box = (b) => { const cs = getComputedStyle(b); return { border: parseFloat(cs.borderTopWidth), h: b.getBoundingClientRect().height, underline: cs.textDecorationLine }; };
      return { docs: docs && box(docs), build: build && box(build) };
    });
    assert.ok(m.docs, `row ${i}: Strategy Docs button exists`);
    assert.ok(m.docs.border >= 1, `row ${i}: Strategy Docs has a visible border like a button, got ${m.docs.border}px`);
    if (m.build) assert.ok(Math.abs(m.docs.h - m.build.h) <= 1, `row ${i}: Strategy Docs is as tall as Build MVP (${m.docs.h} vs ${m.build.h})`);
  }
  await page.close();
});
