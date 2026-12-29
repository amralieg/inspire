import test from 'node:test';
import assert from 'node:assert/strict';
import { HARNESS_USE_CASE, OWNER } from './implementFixtures.js';
import { closeBrowser, goToStep, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const PICKED = 'amr_ali.sales.orders';
const VIEW = 'adb_fe_uae_01.default.order_revenue_metrics';

test('the metric-view note is in the warning colour, never an error colour (D-C149-5)', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, history: [],
    useCase: { ...HARNESS_USE_CASE, primary_table: PICKED, tables_involved: `${PICKED}, ${VIEW}` }, metricViews: [VIEW] });
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    const note = page.locator('[data-metric-view-note]').filter({ hasText: `${VIEW} is a metric view` });
    await note.waitFor();
    const cls = (await note.getAttribute('class')).split(/\s+/);
    assert.ok(cls.includes('bg-warning-bg') && cls.includes('text-warning-fg'), `warning classes, got ${cls.join(' ')}`);
    assert.equal(cls.filter((c) => /error|danger|red/.test(c)).length, 0, 'no error colour class');
    const warn = await page.evaluate(() => {
      const el = document.createElement('span');
      el.className = 'bg-warning-bg text-warning-fg';
      document.body.appendChild(el);
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, fg: s.color };
    });
    const got = await note.evaluate((el) => { const s = getComputedStyle(el); return { bg: s.backgroundColor, fg: s.color }; });
    assert.deepEqual(got, warn, 'the note paints with the warning colours');
    const err = await page.evaluate(() => {
      const el = document.createElement('span');
      el.className = 'bg-error-bg text-error-fg';
      document.body.appendChild(el);
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, fg: s.color };
    });
    assert.notDeepEqual(got, err, 'the note does not paint with the error colours');
  } finally {
    await ui.close();
  }
});
