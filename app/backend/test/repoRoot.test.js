const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO = path.resolve(__dirname, '..', '..', '..');
// CLAUDE.md is the one extra root file: Amr asked for the repo's CLAUDE.md at the root (2026-11-15).
const ROOT_FILES = ['CLAUDE.md', 'LICENSE', 'README.md', 'inspire_installer.py'];
const ROOT_DOT_FILES = new Set(['.git', '.gitignore', '.gitattributes', '.github']);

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

test('the README gives the three install steps: download the installer from the latest release, import it, run it', () => {
  const readme = fs.readFileSync(path.join(REPO, 'README.md'), 'utf8');
  const lines = readme.split('\n');
  const first = lines.findIndex((line) => /^\d\. /.test(line));
  const steps = [];
  for (let i = first; i >= 0 && i < lines.length && /^\d\. /.test(lines[i]); i += 1) steps.push(lines[i]);
  assert.equal(steps.length, 3, readme);
  assert.match(steps[0], /https:\/\/github\.com\/amralieg\/inspire\/releases\/latest\/download\/inspire_installer\.py/);
  assert.match(steps[1], /[Ii]mport/);
  assert.match(steps[2], /[Rr]un/);
  assert.doesNotMatch(readme, /releases\/download\/v|releases\/tag\/v|api\.github\.com/);
  assert.doesNotMatch(readme, /[\u2013\u2014]/);
});

test('the committed root tree (what a merge brings in) holds only the allowed root entries, so builder report folders never land on dev', () => {
  const { execFileSync } = require('node:child_process');
  const tracked = execFileSync('git', ['ls-tree', '--name-only', 'HEAD'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter(Boolean);
  const entries = tracked.filter((name) => !ROOT_DOT_FILES.has(name)).sort();
  assert.deepEqual(entries, [...ROOT_FILES, 'app'].sort());
});
