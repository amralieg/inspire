import test from 'node:test'; import assert from 'node:assert/strict';
import { expectOn, closeBrowser } from './dryRun.mjs'; import { spec } from '../walkhash.mjs';
test.after(closeBrowser);
const served = (name) => `<script src="/assets/${name}"></script><script src="/assets/vendor-zz9.js"></script>`;
test('REQ-1412 must-keep: a served entry asset equal to the built one passes', async () => {
  assert.deepEqual(await expectOn(spec, served('index-AbC123.js'), { want: 'index-AbC123.js' }), []);
});
test('REQ-1412 must-fail: a served entry asset that differs from the built one fails with both names', async () => {
  const failures = await expectOn(spec, served('index-OLD999.js'), { want: 'index-AbC123.js' });
  assert.equal(failures.length, 1);
  assert.match(failures[0], /index-OLD999\.js/); assert.match(failures[0], /index-AbC123\.js/);
});
test('REQ-1412 must-fail: a page with no entry asset fails', async () => {
  assert.equal((await expectOn(spec, '<p>no scripts</p>', { want: 'index-AbC123.js' })).length, 1);
});
test('REQ-1412 declares that it needs the built asset name', () => {
  assert.deepEqual(spec.needs, ['want']);
});
