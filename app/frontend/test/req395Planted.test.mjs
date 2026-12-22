// REQ-395: the build timer counts from the click and never moves back when the server answers with a later start.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as realControl from '../src/lib/implementControl.js';
import { mvpProgressSummary } from '../src/lib/mvpProgress.js';

const T0 = Date.parse('2026-11-16T22:00:00Z');
const NOW = T0 + 18000;
const at = (s) => new Date(T0 + s * 1000).toISOString();
const span = (row) => mvpProgressSummary([], row, { now: NOW }).span;
const SERVER = { use_case_id: 'uc-395', spec_version: 5, status: 'queued', created_at: at(7) };

async function planted() { // a temp copy of implementControl.js (imports pointed at the real tree) that never carries the click start
  const src = readFileSync(new URL('../src/lib/implementControl.js', import.meta.url), 'utf8');
  const bad = src.replace('|| !(started > queued.at)) return row;', '|| true) return row;');
  assert.notEqual(src, bad, 'planted edit applied');
  const abs = bad.replace(/from '(\.[^']+)'/g, (_m, n) => `from '${new URL(n, new URL('../src/lib/implementControl.js', import.meta.url)).href}'`);
  const f = join(mkdtempSync(join(tmpdir(), 'req395-')), 'implementControl.js');
  writeFileSync(f, abs);
  return import(pathToFileURL(f).href);
}
async function run(mod) {
  await mod.trackBuildSubmit({ use_case_id: 'uc-395', use_case_name: 'Timer' }, async () => ({ use_case_id: 'uc-395', spec_version: 5 }), null, T0);
  return mod.carriedStart(SERVER);
}

test('REQ-395 must-keep: the server row of the queued build keeps the click as its start, so the timer stays at 18s', async () => {
  const row = await run(realControl);
  assert.equal(row.created_at, at(0));
  assert.equal(span(row), 'Running for 18s');
});
test('REQ-395 must-fail: a copy that adopts the server start makes the timer jump back from 18s to 11s', async () => {
  const row = await run(await planted());
  assert.equal(row.created_at, at(7));
  assert.equal(span(row), 'Running for 11s');
});
