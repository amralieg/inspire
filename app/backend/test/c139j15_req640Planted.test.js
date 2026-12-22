const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SIDE = path.resolve(__dirname, '..');
const APP = path.dirname(SIDE);
const REAL = 'test/c138g4Req640Chunks.test.js';
const FILE = 'lib/scopeDomains.js';
const OLD = 'attempt < 2';
const NEW = 'attempt < 1';

function runInCopy(mutate) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'req640-'));
  try {
    const copy = path.join(root, 'app', 'backend');
    fs.cpSync(SIDE, copy, { recursive: true, filter: (src) => path.basename(src) !== 'node_modules' });
    fs.symlinkSync(path.join(SIDE, 'node_modules'), path.join(copy, 'node_modules'));
    for (const sibling of fs.readdirSync(APP)) {
      if (sibling !== 'backend') fs.symlinkSync(path.join(APP, sibling), path.join(root, 'app', sibling));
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

test('REQ-640 must-fail: a temp copy with a chunk that is never retried fails the real REQ-640 test', () => {
  const got = runInCopy((s) => s.replace(OLD, NEW));
  assert.ok(got.had && got.changed, 'the plant landed in the copy');
  assert.notEqual(got.status, 0, got.out.slice(-800));
});

test('REQ-640 must-keep: an unchanged copy passes the real REQ-640 test', () => {
  const got = runInCopy((s) => s);
  assert.equal(got.status, 0, got.out.slice(-1500));
});
