import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { APP_JS } from './harness.mjs';

const MAIN_BUDGET = 1_300_000;
const MIN_MARGIN = 50_000;

test('the main bundle keeps at least 50 KB under its 1,300,000-byte budget, so one more feature cannot break the build', () => {
  const size = statSync(APP_JS).size;
  assert.ok(MAIN_BUDGET - size >= MIN_MARGIN, `app.js is ${size} bytes, margin ${MAIN_BUDGET - size} bytes, need at least ${MIN_MARGIN}`);
});

test('REQ-066: the record panel and the chart library stay in their own lazy chunks, out of the main bundle', () => {
  const assets = dirname(APP_JS);
  const main = readFileSync(APP_JS, 'utf8');
  for (const [chunk, marker] of [['Records.js', 'work-snz'], ['echarts.js', 'registerTheme']]) {
    assert.ok(!main.includes(marker), `${marker} stays out of app.js`);
    assert.ok(readFileSync(join(assets, chunk), 'utf8').includes(marker), `${chunk} carries ${marker}`);
  }
});
