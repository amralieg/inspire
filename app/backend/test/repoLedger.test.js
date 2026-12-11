'use strict';
// chunk_04_1 (REQ-701): the repo ledger copy is current and the release flow republishes it. Written first, fails on the base.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..', '..');

test('the published ledger carries the latest asks and the release flow republishes it', () => {
  const ledger = fs.readFileSync(path.join(root, 'app', 'docs', 'requirements', 'ledger.md'), 'utf8');
  assert.match(ledger, /^\| REQ-701 /m);
  assert.match(ledger, /^\| REQ-671 /m);
  const claude = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
  const s4 = claude.split(/^## 4\. /m)[1].split(/^## /m)[0];
  assert.match(s4, /ledger_publish\.py/);
});

// REQ-701: the repo CLAUDE.md says how the work is done: it points at the ledger and names the test catalog and the command that runs each suite.
test('REQ-701: the root CLAUDE.md points to the ledger and says how each test suite runs', () => {
  const claude = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
  assert.match(claude, /app\/docs\/requirements\/ledger\.md/, 'CLAUDE.md names the ledger path');
  for (const cmd of ['python -m pytest', 'node --test backend/test/', 'node --test --test-global-setup=test/ui/prebundle.mjs']) {
    assert.ok(claude.includes(cmd), `CLAUDE.md says how tests run: ${cmd}`);
  }
});
