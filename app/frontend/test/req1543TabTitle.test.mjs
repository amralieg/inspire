import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../src/pages/MonitorPage.jsx', import.meta.url), 'utf8');

test('REQ-1543: the browser tab title carries the run name while the monitor page is open', () => {
  assert.match(src, /document\.title = name/);
  assert.match(src, /\[runInfo\?\.run_name\]/);
});
