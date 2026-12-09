// RUN-3: the side pane width is clamped to [360, 70% of the viewport] and saved per person.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clampSidePane, loadSidePane, saveSidePane, sidePaneLimits } from '../src/lib/sidePane.js';

const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), m }; };

test('RUN-3: width clamps to 360 and to 70% of the viewport', () => {
  assert.equal(clampSidePane(100, 'a', 1440), 360);
  assert.equal(clampSidePane(5000, 'a', 1440), 1008);
  assert.equal(clampSidePane(700, 'a', 1440), 700);
  assert.equal(clampSidePane(5000, 'a', 390), 360, 'a phone never gets a max below the min');
  assert.equal(sidePaneLimits('a', 2560).max, 1792);
});

test('RUN-3: the width persists per person and is re-clamped on load', () => {
  const s = store();
  assert.equal(saveSidePane('amy', 640, 1440, s), true);
  assert.equal(loadSidePane('amy', 1440, s), 640);
  assert.equal(loadSidePane('bob', 1440, s), sidePaneLimits('bob', 1440).start, 'another person starts at the default');
  assert.equal(loadSidePane('amy', 800, s), 560, 'a smaller viewport clamps the saved width');
  assert.equal(loadSidePane('amy', 1440, { getItem: () => { throw new Error('blocked'); } }), sidePaneLimits('amy', 1440).start);
});
