import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { strategyDocNeeded } from '../../src/lib/strategyDoc.js';

const real = fileURLToPath(new URL('../../src/lib/strategyDoc.js', import.meta.url));
const planted = fileURLToPath(new URL('../../src/lib/strategyDoc.c140b18_planted.js', import.meta.url));
after(() => rmSync(planted, { force: true }));

const session = { session_id: 7, completed_on: '2026-12-01T10:00:00Z', processing_status: 'completed' };
const failed = { ...session, processing_status: 'failed' };
const UC = [{ id: 1 }];
const other = { name: 'a.xlsx', path: '/r/a.xlsx', is_directory: false };
const pdf = { name: 'A_strategy.pdf', path: '/r/A_strategy.pdf', is_directory: false };

const cases = (fn) => ({
  needed: fn({ session, useCases: UC, rootFiles: [other], tree: {} }),
  listed: fn({ session, useCases: UC, rootFiles: [other, pdf], tree: {} }),
  failedRun: fn({ session: failed, useCases: UC, rootFiles: [other], tree: {} }),
  empty: fn({ session, useCases: [], rootFiles: [other], tree: {} }),
});

async function plant(from, to) {
  const src = readFileSync(real, 'utf8');
  assert.ok(src.includes(from), 'the planted edit targets a line that exists in the real module');
  writeFileSync(planted, src.replace(from, to));
  return (await import(`${planted}?v=${Math.random()}`)).strategyDocNeeded;
}

test('REQ-121 must-keep: the real module builds the PDF only for a finished, well, non-empty run that lists none', () => {
  assert.deepEqual(cases(strategyDocNeeded), { needed: true, listed: false, failedRun: false, empty: false });
});

test('REQ-121 must-fail: a copy that builds for a failed run is caught', async () => {
  const fn = await plant('|| sessionFailed(session)) return false;', ') return false;');
  assert.equal(cases(fn).failedRun, true, 'the planted copy builds for a failed run');
  assert.notDeepEqual(cases(fn), cases(strategyDocNeeded));
});

test('REQ-121 must-fail: a copy that never builds is caught', async () => {
  const fn = await plant('return !hasStrategyDocument(', 'return false && !hasStrategyDocument(');
  assert.equal(cases(fn).needed, false);
  assert.notDeepEqual(cases(fn), cases(strategyDocNeeded));
});
