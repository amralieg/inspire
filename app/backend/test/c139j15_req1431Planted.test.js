const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const BACKEND = path.resolve(__dirname, '..');
const APP = path.dirname(BACKEND);
const JOIN = 'board.start(`${owner}|${keyOf(req)}`, owner,';
const NO_JOIN = 'board.start(`${owner}|${keyOf(req)}|${Math.random()}`, owner,';

function runInCopy(mutate) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'req1431-'));
  try {
    const copy = path.join(root, 'app', 'backend');
    fs.cpSync(BACKEND, copy, { recursive: true, filter: (src) => path.basename(src) !== 'node_modules' });
    fs.symlinkSync(path.join(BACKEND, 'node_modules'), path.join(copy, 'node_modules'));
    for (const sibling of fs.readdirSync(APP)) {
      if (sibling !== 'backend') fs.symlinkSync(path.join(APP, sibling), path.join(root, 'app', sibling));
    }
    const file = path.join(copy, 'lib', 'launchBoard.js');
    const before = fs.readFileSync(file, 'utf8');
    const after = mutate(before);
    fs.writeFileSync(file, after);
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const ran = spawnSync(process.execPath, ['--test', 'test/req1431GenieNoSecondRun.test.js'], { cwd: copy, encoding: 'utf8', timeout: 120000, env });
    return { status: ran.status, changed: before !== after, out: ran.stdout + ran.stderr };
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
}

test('REQ-1431 must-fail: a copy of launchBoard whose repeat press starts its own launch fails the REQ-1431 test', () => {
  const got = runInCopy((s) => s.replace(JOIN, NO_JOIN));
  assert.ok(got.changed, 'the plant landed in the copy');
  assert.notEqual(got.status, 0, got.out.slice(-800));
});

test('REQ-1431 must-keep: an unchanged copy passes the REQ-1431 test', () => {
  const got = runInCopy((s) => s);
  assert.equal(got.status, 0, got.out.slice(-1500));
});
