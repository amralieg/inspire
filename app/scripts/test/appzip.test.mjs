import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// REQ-1430: the App zip step (npm ci x2 + npm run build) had no serverless run; SKIP_BUILD=1 must package the tracked frontend/dist with no npm.
test('REQ-1430 SKIP_BUILD=1 packages the App zip without running npm', () => {
  const work = mkdtempSync(path.join(tmpdir(), 'appzip_'));
  try {
    const out = path.join(work, 'InspireAI-workspace.zip');
    const r = spawnSync('bash', [path.join(APP, 'scripts', 'package-for-workspace.sh')], {
      env: { ...process.env, SKIP_BUILD: '1', ARTIFACT_ZIP: out },
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    const log = `${r.stdout}\n${r.stderr}`;
    assert.equal(r.status, 0, log.slice(-3000));
    assert.doesNotMatch(log, /npm ci|Installing frontend and backend build dependencies/);
    assert.ok(statSync(out).size > 100000, 'zip is missing or empty');
    const names = spawnSync('python3', ['-c', 'import sys,zipfile;print("\\n".join(zipfile.ZipFile(sys.argv[1]).namelist()))', out], { encoding: 'utf8' }).stdout.split('\n');
    for (const need of ['app.yaml', 'backend/build/server.js', 'frontend/dist/index.html']) {
      assert.ok(names.includes(need), `${need} is not in the zip`);
    }
    assert.ok(readFileSync(path.join(APP, 'frontend', 'dist', 'index.html'), 'utf8').length > 0);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
