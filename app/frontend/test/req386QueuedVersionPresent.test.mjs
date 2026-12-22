// REQ-386 (PRESENT): the queued build over a failed v1 reads as the next version, timed from the click. A planted copy that reuses the old row is caught.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as real from '../src/lib/implementControl.js';

const click = 900000;
const iso = (ms) => new Date(ms).toISOString();
const failedV1 = () => ({ use_case_id: 'uc-q', use_case_name: 'Q', spec_version: 1, status: 'failed', created_at: iso(click - 15 * 3600000) });
const shownAfterClick = async (mod) => {
  mod.withPendingBuilds([failedV1()], click - 1);
  await mod.trackBuildSubmit({ use_case_id: 'uc-q', use_case_name: 'Q' }, async () => new Promise(() => {}).constructor.resolve({ session_id: '7', use_case_id: 'uc-q' }), null, click);
  return mod.withPendingBuilds([failedV1()], click + 1000).filter((r) => r.use_case_id === 'uc-q').map((r) => [r.spec_version, r.created_at, r.status]);
};

test('REQ-386: real code shows v2 queued from the click, not the failed v1 start (must-keep)', async () => {
  assert.deepEqual(await shownAfterClick(real), [[2, iso(click), 'queued']]);
});

test('REQ-386: a copy whose queued version is the old row version shows the superseded label, and the check catches it (planted must-fail)', async () => {
  const src = fileURLToPath(new URL('../src/lib/implementControl.js', import.meta.url));
  const base = dirname(src);
  const original = readFileSync(src, 'utf8');
  const absolute = original.replace(/from '(\.[^']+)'/g, (_m, p) => `from '${pathToFileURL(resolve(base, p)).href}'`)
    .replace(/from '(\.[^']+)' with/g, (m) => m);
  const text = absolute.replace('return entry.version ?? (Number(row.spec_version) || 0) + 1;', () => 'return entry.version ?? (Number(row.spec_version) || 0);');
  assert.notEqual(text, absolute);
  const file = join(mkdtempSync(join(tmpdir(), 'req386-')), 'ic.mjs');
  writeFileSync(file, text);
  const broken = await import(pathToFileURL(file).href);
  assert.notDeepEqual(await shownAfterClick(broken), [[2, iso(click), 'queued']]);
});
