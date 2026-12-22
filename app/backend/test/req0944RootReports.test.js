// REQ-0944: a builder reports/ folder at the repo root must never be tracked on dev.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const REPO = path.resolve(__dirname, '..', '..', '..');
const ALLOWED = new Set(['CLAUDE.md', 'LICENSE', 'README.md', 'inspire_installer.py', 'app', '.gitignore', '.gitattributes', '.github']);
const strays = (cwd) => execFileSync('git', ['ls-tree', '--name-only', 'HEAD'], { cwd, encoding: 'utf8' })
  .split('\n').filter(Boolean).filter((n) => !ALLOWED.has(n));

test('REQ-0944 must-keep: the committed root of this tree has no stray entry such as reports/', () => {
  assert.deepEqual(strays(REPO), []);
});

test('REQ-0944 must-fail: a planted reports/ folder at the root of a committed tree is caught', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req0944-'));
  try {
    const git = (...a) => execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: dir, encoding: 'utf8' });
    git('init', '-q');
    fs.writeFileSync(path.join(dir, 'README.md'), 'x');
    fs.mkdirSync(path.join(dir, 'reports'));
    fs.writeFileSync(path.join(dir, 'reports', 'builder_result.md'), 'x');
    git('add', '-A'); git('commit', '-qm', 'plant');
    assert.deepEqual(strays(dir), ['reports']);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
