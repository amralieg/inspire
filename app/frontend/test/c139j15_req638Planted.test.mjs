import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SIDE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.dirname(SIDE);
const REAL = 'test/req638LeftOut.test.mjs';
const FILE = 'src/lib/classifyTree.js';
const OLD = 'sibs.forEach((s) => { if (was.get(s.fqn) === false && now.get(s.fqn)) next[s.fqn] = false; });';
const NEW = 'sibs.forEach(() => {});';

function runInCopy(mutate) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'req638-'));
  try {
    const copy = path.join(root, 'app', 'frontend');
    fs.cpSync(SIDE, copy, { recursive: true, filter: (src) => path.basename(src) !== 'node_modules' });
    fs.symlinkSync(path.join(SIDE, 'node_modules'), path.join(copy, 'node_modules'));
    for (const sibling of fs.readdirSync(APP)) {
      if (sibling !== 'frontend') fs.symlinkSync(path.join(APP, sibling), path.join(root, 'app', sibling));
    }
    const file = path.join(copy, FILE);
    const before = fs.readFileSync(file, 'utf8');
    const after = mutate(before);
    fs.writeFileSync(file, after);
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const ran = spawnSync(process.execPath, ['--test', REAL], { cwd: copy, encoding: 'utf8', timeout: 170000, env });
    return { status: ran.status, changed: before !== after, had: before.includes(OLD), out: ran.stdout + ran.stderr };
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
}

test('REQ-638 must-fail: a temp copy with a move that empties the left-out siblings fails the real REQ-638 test', () => {
  const got = runInCopy((s) => s.replace(OLD, NEW));
  assert.ok(got.had && got.changed, 'the plant landed in the copy');
  assert.notEqual(got.status, 0, got.out.slice(-800));
});

test('REQ-638 must-keep: an unchanged copy passes the real REQ-638 test', () => {
  const got = runInCopy((s) => s);
  assert.equal(got.status, 0, got.out.slice(-1500));
});
