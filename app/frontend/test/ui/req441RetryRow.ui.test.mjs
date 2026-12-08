// REQ-441 (bulk value run, 21 Nov; per-row Retry built in d366d3128, 7 Dec) read next to REQ-516 (compact rows, 24 Nov; REQ-441 is the OLDER ask):
// a Review row whose value calculation FAILED shows the reason and one Retry, so it has exactly one control more than a normal row (9, not 8) and
// stays under 212px. The normal-row caps stay in req510L5ReviewDeclutter (8 controls) and req516ReviewRows (140-192px).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);
const CONTROLS = 'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"]';

test('REQ-441: a row whose auto value calculation failed offers Retry: one extra control, row at most 212px', async () => {
  // A 500 (not a 422) on the case plan is a failure the person can retry.
  const ui = await openUi('results', REVIEW_STATE, '', { mount: (app) => { app.post('/api/inspire/value/case-plan', (_req, res) => res.status(500).json({ error: 'The plan failed.' })); } });
  const { page } = ui;
  try {
    await page.locator('[data-use-case-row] [data-value-retry]').first().waitFor({ timeout: 20000 });
    const rows = await page.locator('[data-use-case-row]').evaluateAll((els, sel) => els.map((r) => ({ controls: r.querySelectorAll(sel).length, retry: r.querySelectorAll('[data-value-retry]').length, h: r.getBoundingClientRect().height })), CONTROLS);
    for (const r of rows.filter((x) => x.retry)) {
      assert.equal(r.retry, 1, 'one Retry per failed row');
      assert.ok(r.controls <= 9, `a failed row has ${r.controls} controls > 9 (8 plus the Retry)`);
      assert.ok(r.h <= 212, `a failed row is ${r.h}px > 212`);
    }
    assert.ok(ui.pageErrors.every((e) => /status of 500/.test(e)), `only the planned 500s are logged (${ui.pageErrors})`);
  } finally {
    await ui.close();
  }
});
