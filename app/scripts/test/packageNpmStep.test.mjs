import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'package-for-workspace.sh');

function run(installed) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pkgnpm_'));
  try {
    fs.mkdirSync(path.join(root, 'scripts'));
    fs.copyFileSync(SCRIPT, path.join(root, 'scripts', 'package-for-workspace.sh'));
    const bin = path.join(root, 'bin');
    fs.mkdirSync(bin);
    const log = path.join(root, 'npm.log');
    fs.writeFileSync(path.join(bin, 'npm'), `#!/bin/sh\necho "$PWD $*" >> "${log}"\nexit 0\n`, { mode: 0o755 });
    for (const dir of ['frontend', 'backend']) {
      fs.mkdirSync(path.join(root, dir, 'node_modules'), { recursive: true });
      fs.writeFileSync(path.join(root, dir, 'package-lock.json'), '{}');
      if (installed) fs.writeFileSync(path.join(root, dir, 'node_modules', '.package-lock.json'), '{}', { mode: 0o644 });
      if (installed) fs.utimesSync(path.join(root, dir, 'node_modules', '.package-lock.json'), new Date(Date.now() + 5000), new Date(Date.now() + 5000));
    }
    spawnSync('bash', [path.join(root, 'scripts', 'package-for-workspace.sh')], { cwd: root, env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, ARTIFACT_ZIP: path.join(root, 'out.zip') }, encoding: 'utf8' });
    return fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter(Boolean) : [];
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
}

test('REQ-1430 the App zip build runs no npm ci when node_modules already match the lockfile (no registry needed)', () => {
  assert.deepEqual(run(true).filter((l) => / ci( |$)/.test(l)), []);
});

test('REQ-1430 the App zip build still runs npm ci for a missing or stale node_modules', () => {
  const ci = run(false).filter((l) => / ci( |$)/.test(l));
  assert.equal(ci.length, 2);
  assert.ok(ci.some((l) => l.includes('--ignore-scripts')));
});
