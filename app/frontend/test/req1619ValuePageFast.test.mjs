import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const file = new URL('./ui/req1540ValuePage.ui.test.mjs', import.meta.url);

test('REQ-1619: req1540ValuePage starts no browser and renders to static markup', () => {
  const s = readFileSync(file, 'utf8');
  assert.ok(!/playwright|chromium|puppeteer|launch\(/.test(s));
  assert.match(s, /renderToStaticMarkup/);
});

test('REQ-1619: req1540ValuePage runs in under 5 seconds', () => {
  const t = Date.now();
  const r = spawnSync(process.execPath, ['--test', file.pathname], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout.slice(-400));
  assert.ok(Date.now() - t < 5000, `took ${Date.now() - t} ms`);
});

const runs = (f) => [1, 2, 3, 4, 5].map(() => {
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=spec', f], { encoding: 'utf8', env: { ...process.env, NODE_TEST_CONTEXT: undefined } });
  assert.equal(r.status, 0, r.stdout.slice(-400));
  return Number(/duration_ms ([\d.]+)/.exec(r.stdout)[1]);
}).sort((a, b) => a - b);

test('REQ-1619: req1540ValuePage runs in under half the time of its pre-speedup version', () => {
  const before = runs(new URL('./ui/req1540ValuePage.pre1619.fixture.mjs', import.meta.url).pathname)[2];
  const after = runs(file.pathname)[0];
  assert.ok(after < before / 2, `now ${after} ms, before ${before} ms`);
});
