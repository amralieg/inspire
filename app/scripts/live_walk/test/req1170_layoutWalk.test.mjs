import test from 'node:test'; import assert from 'node:assert/strict';
import { expectOn, closeBrowser } from './dryRun.mjs'; import { spec, LAYOUTS } from '../wpaws/wp_layout.mjs';
test.after(closeBrowser);
const page = (label, extra = '') => `<main><h1>${label}</h1><p>${'Sales and payment data for the selected period. '.repeat(4)}</p><ul><li>a</li><li>b</li><li>c</li></ul>${extra}</main>`;
const VPS = [{ width: 1440, height: 900 }, { width: 1280, height: 800 }];
test('REQ-1170: all six layouts are covered by the walk step', () => {
  assert.deepEqual(Object.keys(LAYOUTS), ['review', 'accuracy', 'explore', 'ask', 'scenarios', 'plan']);
});
test('REQ-1170: each layout passes when it shows its mode label and data, at both viewports', async () => {
  for (const l of Object.keys(LAYOUTS)) for (const vp of VPS) assert.deepEqual(await expectOn(spec, page(l), { layout: l }, vp), [], `${l} ${vp.width}`);
});
test('REQ-1170: the Accuracy layout fails without its title or active tab label (walk072 symptom)', async () => {
  const f = await expectOn(spec, page('Overview'), { layout: 'accuracy' });
  assert.ok(f.some((x) => /mode label/.test(x)), f.join('|'));
});
test('REQ-1170: a layout with no data, error text or sideways scroll fails', async () => {
  assert.ok((await expectOn(spec, `<main><h1>Plan</h1><p>${'x '.repeat(80)}</p></main>`, { layout: 'plan' })).some((x) => /no data/.test(x)));
  assert.ok((await expectOn(spec, page('Ask', '<p>Something went wrong</p>'), { layout: 'ask' })).some((x) => /visual defect/.test(x)));
  assert.ok((await expectOn(spec, page('Explore', '<div style="width:3000px;height:5px"></div>'), { layout: 'explore' })).some((x) => /sideways/.test(x)));
  await assert.rejects(expectOn(spec, page('x'), { layout: 'nope' }).then(() => spec.steps(null, { layout: 'nope' })), /--layout one of/);
});
