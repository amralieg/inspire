// REQ-AUD-19: the process rules live in the project CLAUDE.md. The same checker runs on the real file and on a temp copy with the rules removed.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const REAL = path.join(__dirname, '..', '..', '..', 'CLAUDE.md');
const NEEDS = {
  'REQ-AUD-19': [/Wireframes first/, /interactive HTML in the browser/, /wait for the owner's reaction/, /default after 5 minutes: build the recommended option/, /A UI brief links the wireframe file/],
};
const missing = (file) => {
  const text = fs.readFileSync(file, 'utf8');
  return Object.entries(NEEDS).flatMap(([id, res]) => res.filter((re) => !re.test(text)).map((re) => `${id}: ${re}`));
};

test('REQ-AUD-19 must-keep: the real CLAUDE.md carries every rule', () => { assert.deepEqual(missing(REAL), []); });

test('REQ-AUD-19 planted must-fail: a temp copy without the rules is caught', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aud1920-'));
  const copy = path.join(dir, 'CLAUDE.md');
  const stripped = fs.readFileSync(REAL, 'utf8').split('\n').filter((l) => !/Wireframes first/.test(l)).join('\n');
  fs.writeFileSync(copy, stripped);
  const got = missing(copy);
  fs.rmSync(dir, { recursive: true });
  assert.ok(got.length > 0 && got.every((m) => m.startsWith('REQ-AUD-19')), String(got));
});
