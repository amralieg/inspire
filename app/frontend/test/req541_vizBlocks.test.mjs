import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/vizBlocks.js';

test('REQ-541 vizBlocks', () => {
  const { MOTIONS, VIZ_BLOCKS, blockMotion } = m;
  assert.equal(VIZ_BLOCKS.length, 14);
  assert.equal(MOTIONS.length, 10);
  assert.deepEqual(blockMotion('bar', 'rise', false), { kind: 'bar', motion: 'rise' });
  assert.equal(blockMotion('bar', 'rise', true).motion, 'static');
  assert.equal(blockMotion('nope', 'rise', false), null);
});
