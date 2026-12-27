// D-UPDATED: the App shows "Data refreshed <time>" and "App published <time>" separately; an unknown publish time is not invented.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { bannerText as real } from '../src/freshness.js';

const NOW = Date.parse('2026-11-15T12:00:00Z');
const fresh = { last_success: { ended: '2026-11-15T06:04:00Z' } };
const BUILT = '2026-11-15T08:00:00Z';

async function planted() { // a temp copy of freshness.js (imports pointed at the real src) whose banner no longer prints the publish time
  const dir = mkdtempSync(join(tmpdir(), 'dupdated-'));
  const real = readFileSync(new URL('../src/freshness.js', import.meta.url), 'utf8');
  const bad = real.replace("${built ? ` · App published ${built}` : ''}", '');
  assert.notEqual(real, bad, 'planted edit applied');
  const f = join(dir, 'freshness.js');
  writeFileSync(f, bad.replace(/from '\.\/([^']+)'/g, (_m, n) => `from '${new URL(`../src/${n}`, import.meta.url).href}'`));
  return (await import(pathToFileURL(f).href)).bannerText;
}

test('D-UPDATED must-keep: the refresh time and the publish time are two separate statements', () => {
  const text = real(fresh, NOW, false, BUILT);
  assert.match(text, /^Data refreshed [^·]+UTC · App published .*UTC$/);
  assert.equal(/App published/.test(real(fresh, NOW, false, '')), false);
});
test('D-UPDATED must-fail: a banner copy that drops the publish time fails the same check', async () => {
  const text = (await planted())(fresh, NOW, false, BUILT);
  assert.equal(/App published/.test(text), false, 'planted copy shows no publish time');
  assert.doesNotMatch(text, /^Data refreshed [^·]+UTC · App published .*UTC$/);
});
