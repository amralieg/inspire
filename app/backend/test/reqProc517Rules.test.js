const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const REAL = path.join(__dirname, '..', '..', '..', 'CLAUDE.md');
const NEEDS = [/Builder slots \(REQ-517-proc/, /at least 6 builders running on disjoint files/, /refilled in the same beat/];
const missing = (file) => { const text = fs.readFileSync(file, 'utf8'); return NEEDS.filter((re) => !re.test(text)).map(String); };

test('REQ-517-proc must-keep: the real CLAUDE.md carries the builder-slot rule', () => { assert.deepEqual(missing(REAL), []); });

test('REQ-517-proc must-fail: a copy without the rule is caught', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proc517-'));
  const copy = path.join(dir, 'CLAUDE.md');
  fs.writeFileSync(copy, fs.readFileSync(REAL, 'utf8').split('\n').filter((l) => !/Builder slots/.test(l)).join('\n'));
  const got = missing(copy);
  fs.rmSync(dir, { recursive: true });
  assert.equal(got.length, NEEDS.length);
});
