const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const REPO = path.resolve(__dirname, '..', '..', '..');
const ALLOWED = ['.github', '.gitignore', 'CLAUDE.md', 'LICENSE', 'README.md', 'app', 'inspire_installer.py'];
const rootOf = (cwd, ref) => execFileSync('git', ['ls-tree', '--name-only', ref], { cwd, encoding: 'utf8' }).split('\n').filter(Boolean);
const strays = (cwd, ref = 'HEAD') => rootOf(cwd, ref).filter((name) => !ALLOWED.includes(name));

function tempRepo(extraDirs) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req0944-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.email=t@example.com', '-c', 'user.name=t', '-c', 'core.hooksPath=/dev/null', ...args], { cwd: dir, stdio: 'ignore' });
  git('init', '-q');
  for (const name of ['CLAUDE.md', 'LICENSE', 'README.md', 'inspire_installer.py']) fs.writeFileSync(path.join(dir, name), 'x');
  for (const d of ['app', ...extraDirs]) { fs.mkdirSync(path.join(dir, d)); fs.writeFileSync(path.join(dir, d, 'f.md'), 'x'); }
  git('add', '-A');
  git('commit', '-q', '-m', 'seed');
  return dir;
}

test('REQ-0944 must-keep: the committed root of this branch has no reports/ or any other stray folder', () => {
  assert.deepEqual(strays(REPO), []);
  assert.ok(!rootOf(REPO, 'HEAD').includes('reports'));
});

test('REQ-0944 must-fail: a commit that lands a root reports/ folder is caught by the same root listing', () => {
  const dir = tempRepo(['reports']);
  try {
    assert.deepEqual(strays(dir), ['reports']);
    assert.deepEqual(strays(tempRepo([])), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
