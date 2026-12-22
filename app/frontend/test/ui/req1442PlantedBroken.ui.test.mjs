// REQ-1442: the toggle that closes "Value across all runs" is proven by planting the old behaviour in a TEMP COPY of the frontend
// (the button only ever opens) and running the real REQ-1442 test there: it must FAIL on the copy. The same test passes on the real
// code in req1442ValueAllRunsClose.ui.test.mjs (must-keep). Nothing is written into src.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const APP = path.dirname(FRONTEND);
const TOGGLE = 'onClick={() => setShowValue((on) => !on)}>Value across all runs';
const OPEN_ONLY = 'onClick={() => setShowValue(true)}>Value across all runs';

function runInCopy(mutate) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'req1442-'));
  try {
    const front = path.join(root, 'app', 'frontend');
    fs.mkdirSync(front, { recursive: true });
    for (const name of ['src', 'test', 'public', 'index.html', 'vite.config.js', 'package.json']) {
      if (fs.existsSync(path.join(FRONTEND, name))) fs.cpSync(path.join(FRONTEND, name), path.join(front, name), { recursive: true });
    }
    fs.symlinkSync(path.join(FRONTEND, 'node_modules'), path.join(front, 'node_modules'));
    for (const sibling of fs.readdirSync(APP)) {
      if (sibling !== 'frontend') fs.symlinkSync(path.join(APP, sibling), path.join(root, 'app', sibling));
    }
    const page = path.join(front, 'src', 'pages', 'ChoosePage.jsx');
    const before = fs.readFileSync(page, 'utf8');
    const after = mutate(before);
    fs.writeFileSync(page, after);
    const imports = process.execArgv.flatMap((a, i, all) => (a === '--import' ? ['--import', all[i + 1]] : a.startsWith('--import=') ? [a] : []));
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const ran = spawnSync(process.execPath, [...imports, '--test', '--test-global-setup=test/ui/prebundle.mjs', 'test/ui/req1442ValueAllRunsClose.ui.test.mjs'],
      { cwd: front, encoding: 'utf8', timeout: 180000, env });
    return { status: ran.status, changed: before !== after, out: ran.stdout + ran.stderr };
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
}

test('REQ-1442 must-fail: a copy whose button only opens the panel fails the close test', () => {
  assert.ok(fs.readFileSync(path.join(FRONTEND, 'src', 'pages', 'ChoosePage.jsx'), 'utf8').includes(TOGGLE), 'the real page toggles');
  const got = runInCopy((s) => s.replace(TOGGLE, OPEN_ONLY));
  assert.ok(got.changed, 'the plant landed in the copy');
  assert.notEqual(got.status, 0, 'the close test must fail when the button never closes the panel');
});

test('REQ-1442 must-keep: an unchanged copy of the real code passes the close test', () => {
  const got = runInCopy((s) => s);
  assert.equal(got.status, 0, got.out.slice(-1500));
});
