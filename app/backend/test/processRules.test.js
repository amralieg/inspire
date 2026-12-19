// REQ-AUD-18 / REQ-AUD-19 / REQ-AUD-20: the public CLAUDE.md carries the walk, wireframe and role rules.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const text = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'CLAUDE.md'), 'utf8');
const section = (id) => {
  const m = text.split(/^## /m).find((s) => s.includes(id));
  return m || '';
};

test('REQ-AUD-18: walks sign in with the work browser profile', () => {
  const s = section('REQ-AUD-18');
  assert.match(s, /work Chrome profile/);
  assert.match(s, /never an unmanaged/);
});

test('REQ-AUD-19: wireframes are shown as interactive HTML before building', () => {
  const s = section('REQ-AUD-19');
  assert.match(s, /interactive HTML in the browser/);
  assert.match(s, /Before building/);
});

test('REQ-AUD-20: roles, background tabs, 5-minute default, slots, heartbeat rows', () => {
  const s = section('REQ-AUD-20');
  for (const re of [/builder, the test designer and the test runner are three different/, /background browser tabs/, /5 minutes/, /CI slots/, /while the owner is away/, /Escalation row and a Diff row/]) {
    assert.match(s, re);
  }
});

test('REQ-0802: granted permission means run it yourself, only destructive steps go to the owner', () => {
  const s = section('REQ-0802');
  for (const re of [/full permission/, /never asks the owner to run a command/, /Only destructive steps go to the owner/, /`rm` outside the agent's own folder/, /force-push/, /dropping a catalog/, /including those already running/]) {
    assert.match(s, re);
  }
});

test('must-fail: REQ-0802 matchers reject text that asks the owner to run it', () => {
  const planted = '## 11. Rules (REQ-0802)\n- ask the owner to run it\n';
  assert.doesNotMatch(planted, /never asks the owner to run a command/);
});

test('must-fail: a file without the rules is caught by the same matchers', () => {
  const planted = '## 10. Commits\n- nothing here\n';
  assert.doesNotMatch(planted, /work Chrome profile/);
  assert.doesNotMatch(planted, /interactive HTML in the browser/);
});
