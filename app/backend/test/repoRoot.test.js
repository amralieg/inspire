const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO = path.resolve(__dirname, '..', '..', '..');
// CLAUDE.md is the one extra root file: Amr asked for the repo's CLAUDE.md at the root (2026-11-15).
const ROOT_FILES = ['CLAUDE.md', 'LICENSE', 'README.md', 'inspire_installer.py'];
const ROOT_DOT_FILES = new Set(['.git', '.gitignore', '.gitattributes', '.github']);

// REQ-1530: the one rule, shared by the real-root checks and the planted-folder case below.
function unexpectedRootEntries(entries) {
  const allowed = new Set([...ROOT_FILES, 'app', ...ROOT_DOT_FILES]);
  return entries.filter((name) => !allowed.has(name)).sort();
}

test('REQ-1530 must-fail: a planted root folder (reports/ or walks/) is flagged, in a real directory', () => {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'repoRoot-'));
  try {
    for (const f of ROOT_FILES) fs.writeFileSync(path.join(dir, f), '');
    fs.mkdirSync(path.join(dir, 'app'));
    assert.deepEqual(unexpectedRootEntries(fs.readdirSync(dir)), [], 'must-keep: the allowed layout passes');
    fs.mkdirSync(path.join(dir, 'walks'));
    fs.mkdirSync(path.join(dir, 'reports'));
    assert.deepEqual(unexpectedRootEntries(fs.readdirSync(dir)), ['reports', 'walks']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('REQ-1530 must-keep: result files live under app/, so app/reports and app/walks are not root entries', () => {
  assert.deepEqual(unexpectedRootEntries(['CLAUDE.md', 'LICENSE', 'README.md', 'app', 'inspire_installer.py', '.git', '.github']), []);
  assert.ok(fs.statSync(path.join(REPO, 'app')).isDirectory());
});

test('the repo root holds only the installer, the README, the LICENSE and CLAUDE.md, with everything else in app/', () => {
  const entries = fs.readdirSync(REPO).filter((name) => !ROOT_DOT_FILES.has(name)).sort();
  assert.deepEqual(entries, [...ROOT_FILES, 'app'].sort());
  assert.ok(fs.statSync(path.join(REPO, 'app')).isDirectory());
});

test('the LICENSE is the Apache 2.0 license', () => {
  const license = fs.readFileSync(path.join(REPO, 'LICENSE'), 'utf8');
  assert.match(license, /^\s+Apache License\n\s+Version 2\.0, January 2004\n\s+http:\/\/www\.apache\.org\/licenses\/\n/);
  assert.match(license, /END OF TERMS AND CONDITIONS/);
});

test('the README gives one short paragraph and the three steps: download the installer from the latest release, import it, run it', () => {
  const readme = fs.readFileSync(path.join(REPO, 'README.md'), 'utf8');
  const steps = readme.split('\n').filter((line) => /^\d\. /.test(line));
  assert.equal(steps.length, 3, readme);
  assert.match(steps[0], /https:\/\/github\.com\/amralieg\/inspire\/releases\/latest\/download\/inspire_installer\.py/);
  assert.match(steps[1], /[Ii]mport/);
  assert.match(steps[2], /[Rr]un/);
  assert.doesNotMatch(readme, /releases\/download\/v|releases\/tag\/v|api\.github\.com/);
  assert.doesNotMatch(readme, /[\u2013\u2014]/);
  assert.ok(readme.split('\n').filter((line) => line.trim()).length <= 12, 'short');
});

test('the committed root tree (what a merge brings in) holds only the allowed root entries, so builder report folders never land on dev', () => {
  const { execFileSync } = require('node:child_process');
  const tracked = execFileSync('git', ['ls-tree', '--name-only', 'HEAD'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter(Boolean);
  const entries = tracked.filter((name) => !ROOT_DOT_FILES.has(name)).sort();
  assert.deepEqual(entries, [...ROOT_FILES, 'app'].sort());
});
