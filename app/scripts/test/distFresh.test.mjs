import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkDist, sourceHash, stampPath } from '../dist-stamp.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

test('REQ-1430 the tracked frontend/dist was built from the current frontend/src', () => {
  const r = checkDist();
  assert.ok(r.ok, `stale dist: stamp ${r.have || 'missing'} vs source ${r.want}; run npm run build in frontend and commit dist`);
});

test('REQ-1430 a source edit after the build makes the stamp stale', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'distfresh_'));
  try {
    fs.mkdirSync(path.join(root, 'src'));
    fs.mkdirSync(path.join(root, 'dist'));
    fs.writeFileSync(path.join(root, 'src', 'a.js'), 'one');
    fs.writeFileSync(stampPath(root), `${sourceHash(root)}\n`);
    assert.equal(checkDist(root).ok, true);
    fs.writeFileSync(path.join(root, 'src', 'a.js'), 'two');
    assert.equal(checkDist(root).ok, false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('REQ-1430 SKIP_BUILD packaging runs the dist check and the build writes the stamp', () => {
  const sh = fs.readFileSync(path.join(APP, 'scripts', 'package-for-workspace.sh'), 'utf8');
  assert.match(sh, /SKIP_BUILD.*\n[\s\S]*node "\$APP_ROOT\/scripts\/dist-stamp\.mjs"/);
  const pkg = JSON.parse(fs.readFileSync(path.join(APP, 'frontend', 'package.json'), 'utf8'));
  assert.match(pkg.scripts.build, /dist-stamp\.mjs --write/);
  const r = spawnSync('node', [path.join(APP, 'scripts', 'dist-stamp.mjs')], { encoding: 'utf8', env: { ...process.env, ALLOW_STALE_DIST: '' } });
  assert.equal(r.status, checkDist().ok ? 0 : 1);
});
