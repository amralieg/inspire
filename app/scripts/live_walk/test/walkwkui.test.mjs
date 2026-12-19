// wkui walkers (REQ-546, REQ-618, REQ-823, REQ-824): the pure parts. Run: node --test test/walkwkui.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { leaksIn } from '../walkwkui618.mjs';
import { colourStats } from '../walkwkui823.mjs';
import { spec as s546 } from '../walkwkui546.mjs';
import { spec as s824 } from '../walkwkui824.mjs';
import { spec as s618 } from '../walkwkui618.mjs';

test('REQ-618 walker flags paths, e-mail, IPs, workspace hosts and tokens, and passes a clean report', () => {
  assert.deepEqual(leaksIn('Errors\n- Genie error: could not read the table; try again'), []);
  const bad = leaksIn([['', 'Workspace', 'Users', 'a', 'b'].join('/'), ['a.b', 'c.com'].join(String.fromCharCode(64)), [10, 1, 2, 3].join('.'), ['foo', 6, 'gcp', 'databricks', 'com'].join('.'), ['dapi', '0123456789abcdef0123'].join('')].join(' x '));
  assert.equal(bad.length, 5);
});

test('REQ-823 walker: a page of grey has no colour; tinted top and bottom bands are found', () => {
  const w = 20, h = 100; const grey = new Uint8Array(w * h * 3).fill(200);
  assert.equal(colourStats(grey, w, h).fraction, 0);
  const px = new Uint8Array(w * h * 3).fill(255);
  for (let y = 0; y < h; y++) if (y < 6 || y >= 94) for (let x = 0; x < w; x++) { px.set([200, 30, 30], (y * w + x) * 3); }
  const s = colourStats(px, w, h);
  assert.ok(s.topBandRows > 0 && s.bottomBandRows > 0 && s.fraction >= 0.11, JSON.stringify(s));
});

test('REQ-546 and REQ-824 walkers: a missing page element is a failure, never a silent PASS', async () => {
  assert.ok((await s546.expect({})).some((f) => /BLOCKED|no partly readable/.test(f)));
  assert.ok((await s824.expect()).length > 0);
});

test('REQ-618 walker opens the build page route the app parses (#/build/<session>/<use case>), not the landing page', () => {
  assert.equal(s618.route({ session: '1234567890100000004', uc: 'AI001UC003' }), '/#/build/1234567890100000004/AI001UC003');
});
