import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../../agent/agent/app_shell/web/src/KindParts.jsx', import.meta.url), 'utf8');

test('REQ-780 and REQ-780 note: the measured-effect card prints no ROI row', () => {
  assert.equal(src.split('\n').filter((l) => /\bROI\b|cols\.roi|row\.roi/i.test(l)).length, 0);
  assert.match(src, /cols\.incremental_value/);
});
