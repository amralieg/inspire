import test from 'node:test';
import assert from 'node:assert/strict';
import { noAppVerdict } from '../batchlib.mjs';

test('REQ-1405: a ready MVP with no Open App link fails, it is not blocked', () => {
  const v = noAppVerdict('Genie Agent\nLive\nMVP READY');
  assert.equal(v.ok, false);
  assert.ok(!/^BLOCKED/.test(v.evidence), v.evidence);
  assert.match(v.evidence, /built no App/);
});

test('REQ-1405: a build that has not finished stays blocked', () => {
  assert.match(noAppVerdict('Building outputs').evidence, /^BLOCKED/);
});
