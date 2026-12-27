// REQ-AUD-16 / REQ-AUD-17 / REQ-AUD-18: the repo rule file carries the live-walk-last, ETA and work-profile rules.
// The check runs on the real CLAUDE.md, then on a temp copy with the rules removed: it must reject the copy.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const real = path.join(__dirname, '..', '..', '..', 'CLAUDE.md');

function rulesHold(file) {
  const text = fs.readFileSync(file, 'utf8');
  const walks = (text.split(/^### Live walks/m)[1] || '').split(/^## /m)[0];
  assert.match(walks, /REQ-AUD-16[^\n]*last thing before you hand a build to the owner/);
  assert.match(walks, /Finish every feature and bug first/);
  assert.match(walks, /REQ-AUD-17[^\n]*deployed live, every scenario tested and all green/);
  assert.match(walks, /unknown with the missing input/);
  const s = text.split(/^## /m).find((x) => x.includes('REQ-AUD-18')) || '';
  assert.match(s, /work Chrome profile/);
  assert.match(s, /never an unmanaged or throwaway profile/);
  assert.match(s, /BLOCKED with the sign-in error/);
}

test('REQ-AUD-16/17/18 must-keep: the real CLAUDE.md carries the three rules', () => rulesHold(real));

test('REQ-AUD-16/17/18 must-fail: a copy without them is caught', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aud-'));
  const text = fs.readFileSync(real, 'utf8');
  for (const [from, to] of [['last thing before you hand a build to the owner', 'something'], ['deployed live, every scenario tested and all green', 'done'], ['never an unmanaged or throwaway profile', 'any profile']]) {
    assert.ok(text.includes(from), from);
    const f = path.join(dir, 'CLAUDE.md');
    fs.writeFileSync(f, text.replace(from, to));
    assert.throws(() => rulesHold(f));
  }
  fs.rmSync(dir, { recursive: true });
});
