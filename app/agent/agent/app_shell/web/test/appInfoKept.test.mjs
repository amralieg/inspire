import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appInfo } from './harness.mjs';

// REQ-R5: a test file that opens the same page again must not start Python again (7 cases x 2 s of SDK import made one test run 135 s on CI).
test('the same app info asked twice starts Python once and each caller gets its own copy', () => {
  const first = appInfo({ title: 'Kept desk' });
  const t0 = Date.now();
  const second = appInfo({ title: 'Kept desk' });
  assert.ok(Date.now() - t0 < 300, `the second ask took ${Date.now() - t0} ms`);
  assert.deepEqual(second, first);
  assert.notEqual(second, first);
  second.title = 'changed by the caller';
  assert.equal(appInfo({ title: 'Kept desk' }).title, first.title);
  assert.notDeepEqual(appInfo({ title: 'Other desk' }), first);
});
