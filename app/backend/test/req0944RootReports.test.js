const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

function plant(withReports) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req0944-'));
  const testDir = path.join(dir, 'app', 'backend', 'test');
  fs.mkdirSync(testDir, { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'repoRoot.test.js'), path.join(testDir, 'repoRoot.test.js'));
  for (const f of ['CLAUDE.md', 'LICENSE', 'README.md', 'inspire_installer.py']) {
    fs.copyFileSync(path.join(__dirname, '..', '..', '..', f), path.join(dir, f));
  }
  if (withReports) {
    fs.mkdirSync(path.join(dir, 'reports'));
    fs.writeFileSync(path.join(dir, 'reports', 'builder.md'), 'x');
  }
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'pipe' });
  git('init', '-q');
  git('add', '-A');
  git('-c', 'user.email=a@b.c', '-c', 'user.name=t', 'commit', '-qm', 'x');
  return dir;
}

function cleanEnv() {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  return env;
}

function runGuard(dir) {
  return spawnSync(process.execPath, ['--test', '--test-name-pattern=committed root tree', path.join(dir, 'app', 'backend', 'test', 'repoRoot.test.js')], { cwd: dir, encoding: 'utf8', env: cleanEnv() });
}

test('REQ-0944 a tracked reports/ folder at the root fails the committed-root guard', () => {
  const dir = plant(true);
  assert.notEqual(runGuard(dir).status, 0);
});

test('REQ-0944 a clean tracked root passes the committed-root guard', () => {
  const dir = plant(false);
  assert.equal(runGuard(dir).status, 0);
});
