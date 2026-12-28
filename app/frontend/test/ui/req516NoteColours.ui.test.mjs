import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

// REQ-516-note (Amr: "I would like the value to be the one in red and inspire score just choose another color, or maybe leave it uncolored"):
// on a Review use case row the value box is drawn red and the Inspire score box is drawn in another colour, measured as computed colours in the browser.
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const value = (amount) => ({ totals: [{ currency: 'USD', amount, calculated: amount, estimated: 0 }], n: 2, n_calculated: 2, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0 });
const entry = (amount) => ({ status: 'calculated', verb: 'REDUCE COST', amount, currency: 'USD' });
const totals = { run: { ...value(2500000), excluded: [], by_verb: [] }, use_cases: { 'N01-U01': entry(2000000), 'N01-U02': entry(500000) }, run_value: value(2500000) };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(totals));
};

const hue = ([r, g, b]) => {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max === min) return { sat: 0, h: 0 };
  const d = max - min;
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { sat: d / max, h: h * 60 };
};
const isRed = (rgb) => { const { sat, h } = hue(rgb); return sat > 0.08 && (h <= 20 || h >= 340); };

async function rowColours(page) {
  return page.evaluate(() => {
    const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgb = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); return [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const out = [];
    for (const score of document.querySelectorAll('[data-score-box][data-metric="score"]')) {
      let row = score.parentElement;
      while (row && !row.querySelector('[data-value-box][data-value-box-state="calculated"], [data-value-box][data-value-box-state="measured"], [data-value-box][data-value-box-state="estimated"]')) row = row.parentElement;
      const box = row && row.querySelector('[data-value-box]');
      if (!box) continue;
      const s = getComputedStyle(score), v = getComputedStyle(box);
      out.push({ valueBg: rgb(v.backgroundColor), valueBorder: rgb(v.borderTopColor), scoreBg: rgb(s.backgroundColor), scoreBorder: rgb(s.borderTopColor), state: box.dataset.valueBoxState });
    }
    return out;
  });
}

test('REQ-516-note: on a Review row the value box is red and the Inspire score box is another colour', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount });
  try {
    const { page } = ui;
    await page.locator('[data-score-box][data-metric="score"]').first().waitFor({ timeout: 20000 });
    await page.locator('[data-value-box]').first().waitFor({ timeout: 20000 });
    const rows = await rowColours(page);
    assert.ok(rows.length > 0, 'a use case row shows both a score box and a value box');
    for (const r of rows) {
      assert.ok(isRed(r.valueBg) || isRed(r.valueBorder), `the value box is red (bg ${r.valueBg}, border ${r.valueBorder})`);
      assert.ok(!isRed(r.scoreBg) && !isRed(r.scoreBorder), `the score box is not red (bg ${r.scoreBg}, border ${r.scoreBorder})`);
      assert.notDeepEqual(r.valueBg, r.scoreBg, 'the two boxes are two different colours');
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
