import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreTileTone, SCORE_TILE_CLASS } from '../../src/lib/useCaseFields.js';

test('REQ-524: the red outline marks the value tile, never the score tile, and sits inside the tile', () => {
  assert.equal(scoreTileTone('go/inspire score', 7.78), 'plain');
  assert.equal(scoreTileTone('Value', 173000), 'alert');
  assert.equal(scoreTileTone('Value', null), 'plain');
  assert.match(SCORE_TILE_CLASS.alert, /ring-inset/);
});
