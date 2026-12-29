// REQ-754-c27: the side panel deep value shows the whole formula, each input with value and source, ramp, cost and the ordered range, without Calculate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-754: deep value shows formula, inputs with sources, ramp, cost and ordered range', async () => {
  const ui = await openUi('deepValue');
  try {
    const panel = ui.page.locator('[data-deep-value]');
    await until(async () => (await panel.count()) === 1, 'the deep value shows');
    const text = await panel.innerText();
    assert.ok(text.includes('tickets_per_year * minutes_saved * cost_per_minute'));
    assert.match(text, /tickets_per_year: 12,000 \(from the data/);
    assert.match(text, /minutes_saved: 6 \(assumption/);
    assert.match(text, /25% \/ 60% \/ 100%/);
    assert.match(text, /40,000 a year to run/);
    const m = text.match(/most likely ([\d,]+), between ([\d,]+) and ([\d,]+)/);
    assert.ok(m, 'the range sentence shows');
    const [expected, low, high] = m.slice(1).map((v) => Number(v.replace(/,/g, '')));
    assert.deepEqual([low, expected, high], [30000, 65000, 90000]);
    assert.ok(low < expected && expected < high);
    assert.equal(await ui.page.locator('[data-value-calculate]').count(), 0);
  } finally { await ui.close(); }
});
