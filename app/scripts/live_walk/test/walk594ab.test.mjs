import test from 'node:test'; import assert from 'node:assert/strict';
import { expectOn, closeBrowser } from './dryRun.mjs'; import { spec as s594 } from '../walk594ab.mjs'; import { spec as s593 } from '../walk593g3.mjs';
test.after(closeBrowser);
const steps = (bar) => Array.from({ length: 5 }, (_, k) => ({ k, title: `s${k}`, bar, boxes: ['volume=12,167', 'value=$80K'] }));
test('REQ-594ab: every step has a bar and a volume number from the data', async () => {
  globalThis.__w594 = { steps: steps(true), changed: true }; assert.deepEqual(await expectOn(s594, '<p>x</p>'), []);
});
test('REQ-594ab: fails when one step has no formula bar', async () => {
  const st = steps(true); st[2].bar = false; globalThis.__w594 = { steps: st, changed: null }; assert.ok((await expectOn(s594, '<p>x</p>')).some((f) => /no visible formula bar on step 2/.test(f)));
});
test('REQ-594ab: fails when the volume is not set or the bar does not update', async () => {
  const st = steps(true); st.forEach((s) => { s.boxes = ['volume=Not set']; }); globalThis.__w594 = { steps: st, changed: false, changedAt: 'x' };
  const f = await expectOn(s594, '<p>x</p>'); assert.ok(f.some((x) => /Records counted/.test(x)) && f.some((x) => /did not change/.test(x)));
});
const cv = (paint) => `<canvas data-pdf-page="1" width="40" height="40"></canvas><canvas data-pdf-page="2" width="40" height="40"></canvas><script>document.querySelectorAll('canvas').forEach((c,i)=>{const x=c.getContext('2d'); if(${paint}){x.fillStyle='#08c';x.fillRect(0,0,20,40);x.fillStyle='#c80';x.fillRect(20,0,10,40);}})</script>`;
test('REQ-593g-3: two painted pages pass; blank pages and a single page fail', async () => {
  assert.deepEqual(await expectOn(s593, cv(true)), []);
  assert.ok((await expectOn(s593, cv(false))).some((f) => /blank/.test(f)));
  assert.ok((await expectOn(s593, '<canvas data-pdf-page="1" width="40" height="40"></canvas>')).some((f) => /expected a cover/.test(f)));
});
