import test from 'node:test';
import assert from 'node:assert/strict';
import { samplesCopyNotice } from '../src/lib/implementWizard.js';

test('the notice says why the samples are copied and how many', () => {
  const text = samplesCopyNotice({ tables: ['samples.a.x', 'samples.a.y'], schema: 'main.mine' });
  assert.match(text, /cannot be shared with a build/);
  assert.match(text, /even though you can read them/);
  assert.match(text, /2 sample tables into main\.mine/);
  assert.match(samplesCopyNotice({ tables: ['samples.a.x'], schema: 'main.mine' }), /1 sample table into/);
});

test('no copies means no notice', () => {
  assert.equal(samplesCopyNotice(null), '');
  assert.equal(samplesCopyNotice({ tables: [], schema: 'main.mine' }), '');
});
