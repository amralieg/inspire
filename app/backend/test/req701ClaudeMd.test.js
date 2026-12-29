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

const { spawnSync } = require('node:child_process');

const scan = (text) => {
  const code = 'import sys, json; sys.path.insert(0, sys.argv[1]); import secret_scan; print(json.dumps(secret_scan.scan_text(sys.stdin.read())))';
  const r = spawnSync('python3', ['-I', '-c', code, path.join(root, 'app', 'scripts')], { input: text, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
};

test('REQ-701: CLAUDE.md and the ledger carry no secrets or local paths (scripts/secret_scan.py rules)', () => {
  const ledger = fs.readFileSync(path.join(root, 'app', 'docs', 'requirements', 'ledger.md'), 'utf8');
  for (const [name, text] of [['CLAUDE.md', claude], ['ledger.md', ledger]]) assert.deepEqual(scan(text), [], name);
});

test('REQ-701 must-fail: the imported secret_scan rules catch planted values', () => {
  const planted = ['dapi' + '0123456789abcdef0123', 'see /home/someone/inspire', 'AKIA' + 'ABCDEFGHIJKLMNOP', '-----BEGIN RSA PRIVATE ' + 'KEY-----'];
  for (const t of planted) assert.ok(scan(t).length > 0, t);
});
