'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..', '..');
const SECRET = /dapi[0-9a-f]{20,}|ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|Bearer [A-Za-z0-9._-]{30,}/;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/;
const WORKSPACE_URL = /https?:\/\/[a-z0-9.-]*(?:cloud\.databricks\.com|azuredatabricks\.net|gcp\.databricks\.com)/i;
const leaks = (text) => [SECRET, EMAIL, WORKSPACE_URL].filter((re) => re.test(text)).map(String);

test('REQ-701 the repo ledger and the repo CLAUDE.md carry no token, key, email or workspace URL', () => {
  for (const f of [['app', 'docs', 'requirements', 'ledger.md'], ['CLAUDE.md']]) {
    assert.deepEqual(leaks(fs.readFileSync(path.join(root, ...f), 'utf8')), [], f.join('/'));
  }
});

test('REQ-701 the leak check catches planted secrets and keeps a clean line', () => {
  assert.equal(leaks('token dapi' + '0123456789abcdef0123').length, 1);
  assert.equal(leaks('mail a.b@example.com').length, 1);
  assert.equal(leaks('open https://adb-1.2.azuredatabricks.net/x').length, 1);
  assert.deepEqual(leaks('| REQ-701 | the ledger is in the repo |'), []);
});
