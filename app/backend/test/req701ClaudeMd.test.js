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

test('REQ-701: the repo CLAUDE.md points to the test catalog and the files it points to exist', () => {
  const m = claude.match(/Test catalog: .*`(app\/docs\/testing\/[^`]+)`/);
  assert.ok(m, 'CLAUDE.md names the test catalog');
  assert.ok(fs.existsSync(path.join(root, m[1])), m[1]);
  for (const dir of ['app/agent/tests', 'app/backend/test', 'app/agent/agent/app_shell/web', 'app/frontend/test/ui']) {
    assert.ok(claude.includes(`\`${dir}\``), dir);
    assert.ok(fs.existsSync(path.join(root, dir)), dir);
  }
});

const SECRETS = [/dapi[0-9a-f]{20,}/, /ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/, /AKIA[0-9A-Z]{16}/, /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /(?:password|secret|token)\s*[:=]\s*['"][^'"\s]{12,}['"]/i, /\/Users\/[a-z0-9._-]+\//i, /\/home\/[a-z0-9._-]+\//i];
const CUSTOMERS = [/\bwalmart\b/i, /\bdeloitte\b/i, /\bcarrefour\b/i, /\bemirates\b/i, /\bmajid al futtaim\b/i, /\bsaudi aramco\b/i, /\bunilever\b/i, /\bnestl[eé]\b/i];

test('REQ-701: CLAUDE.md and the ledger carry no secrets, local paths or customer names', () => {
  const ledger = fs.readFileSync(path.join(root, 'app', 'docs', 'requirements', 'ledger.md'), 'utf8');
  for (const [name, text] of [['CLAUDE.md', claude], ['ledger.md', ledger]]) {
    for (const re of [...SECRETS, ...CUSTOMERS]) assert.ok(!re.test(text), `${name} matches ${re}`);
  }
});

test('REQ-701 must-fail: the secret and customer patterns catch planted values', () => {
  const planted = ['token: "abcdefghijklmnop1234"', 'dapi' + '0123456789abcdef0123', 'see /home/someone/inspire', 'Walmart pilot', 'AKIA' + 'ABCDEFGHIJKLMNOP'];
  for (const t of planted) assert.ok([...SECRETS, ...CUSTOMERS].some((re) => re.test(t)), t);
});
