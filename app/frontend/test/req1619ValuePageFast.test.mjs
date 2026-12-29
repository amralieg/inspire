import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const file = new URL('./ui/req1540ValuePage.ui.test.mjs', import.meta.url);
const { NODE_TEST_CONTEXT, ...ENV } = process.env;

test('REQ-1619: req1540ValuePage starts no browser and renders to static markup', () => {
  const s = readFileSync(file, 'utf8');
  assert.ok(!/playwright|chromium|puppeteer|launch\(/.test(s));
  assert.match(s, /renderToStaticMarkup/);
});

test('REQ-1619: req1540ValuePage runs in under 5 seconds', () => {
  const t = Date.now();
  const r = spawnSync(process.execPath, ['--test', file.pathname], { encoding: 'utf8', env: ENV });
  assert.equal(r.status, 0, r.stdout.slice(-400));
  assert.ok(Date.now() - t < 5000, `took ${Date.now() - t} ms`);
});

test('REQ-1619: req1540ValuePage renders the value view without loading the lucide-react icon set', () => {
  const dir = mkdtempSync(join(tmpdir(), 'req1619_'));
  try {
    const hook = join(dir, 'hook.cjs');
    const log = join(dir, 'loaded.txt');
    writeFileSync(hook, `const M = require('module'); const fs = require('fs'); const load = M._load;
M._load = function (id, ...rest) { if (id === 'lucide-react') fs.appendFileSync(${JSON.stringify(log)}, id + '\\n'); return load.call(this, id, ...rest); };`);
    const r = spawnSync(process.execPath, ['--test', file.pathname], { encoding: 'utf8', env: { ...ENV, NODE_OPTIONS: `--require ${hook}` } });
    assert.equal(r.status, 0, r.stdout.slice(-400));
    assert.equal(existsSync(log), false, 'lucide-react was loaded');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
