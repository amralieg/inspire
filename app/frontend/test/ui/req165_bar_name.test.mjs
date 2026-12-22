import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as wording from '../../src/lib/qualityBarWording.js';

test('REQ-165: the bar is named once, by the helper, and the filter title reads it', () => {
  assert.equal(wording.qualityBarName('Good'), 'your Good bar');
  assert.equal(wording.qualityBarName(), 'your quality bar');
  assert.equal(wording.qualityBarCountText(2, 1, 'Good'), `1 of 2 use cases meet ${wording.qualityBarName('Good')}`);
  const page = readFileSync(new URL('../../src/pages/ResultsPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /meets \$\{qualityBarName\(runOutcome\.mode\)\}/);
});
