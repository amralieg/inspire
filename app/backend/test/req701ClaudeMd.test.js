'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = process.env.REQ701_ROOT || path.resolve(__dirname, '..', '..', '..');
const claude = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');

test('REQ-701: the repo CLAUDE.md points to the ledger and the ledger file exists in the repo', () => {
  assert.match(claude, /Read `app\/docs\/requirements\/ledger\.md` before any work/);
  assert.match(claude, /ledger\.md` is the single source of truth for every ask/);
  assert.ok(fs.existsSync(path.join(root, 'app', 'docs', 'requirements', 'ledger.md')));
});

test('REQ-701: the repo CLAUDE.md says how tests run for each suite', () => {
  const s3 = claude.split(/^## 3\. How we test/m)[1].split(/^## /m)[0];
  for (const cmd of ['python -m pytest', 'node --test backend/test', 'node --test --test-timeout=120000', 'test/ui/prebundle.mjs']) {
    assert.ok(s3.includes(cmd), cmd);
  }
});
