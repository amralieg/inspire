// REQ-E2E-01 (fixe2e01i, D-C90-03): an App another install's principal created is never a merge target, so the Build MVP step of the
// Discover -> value -> docs -> build -> run chain cannot try to manage an App it does not own. The full chain is a live walk (not run here).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const APP = path.join(__dirname, '..', '..');
const FILE = path.join('backend', 'lib', 'inspireImplement.js');

function load(from, to) {
  if (!from) return require(path.join(APP, FILE));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e01-'));
  for (const d of ['backend/lib', 'frontend/src/lib', 'shared', 'agent/agent/app_shell']) fs.cpSync(path.join(APP, d), path.join(dir, d), { recursive: true });
  const file = path.join(dir, FILE);
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(text.includes(from), 'mutation target present');
  fs.writeFileSync(file, text.replace(from, to));
  return require(file);
}

const MINE = '11111111-2222-3333-4444-555555555555';
const OTHER = '99999999-8888-7777-6666-555555555555';
const ENTRY = { id: 'churn-desk', holders: [{ session_id: '42', use_case_id: 'N01-U02', use_case_name: 'Forecast demand', app_access: 'sp' }] };
const got = (creator) => ({ ok: true, data: { name: 'churn-desk', creator, description: 'go/inspire use case N01-U02 (session 42): Forecast demand' } });

function proof(I) {
  assert.equal(I.mergeTarget('app', ENTRY, got(OTHER), '', null, MINE), null, 'an App another install created is not a merge target');
  const own = I.mergeTarget('app', ENTRY, got(MINE), '', null, MINE);
  assert.equal(own && own.name, 'churn-desk', 'this install\'s own App stays a merge target');
  assert.ok(I.mergeTarget('app', ENTRY, got('someone@example.com'), '', null, MINE), 'a person-created App (not a principal id) is kept');
  assert.ok(I.mergeTarget('app', ENTRY, got(OTHER), '', null, ''), 'with no install id nothing is filtered');
}

test('REQ-E2E-01 must-keep: the real mergeTarget drops other installs\' Apps and keeps its own', () => {
  proof(load());
});

test('REQ-E2E-01 must-fail: a mergeTarget that offers another install\'s App is caught', () => {
  const bad = load("if (name === 'app' && appOfOtherInstall(d, installId)) return null;", '');
  assert.throws(() => proof(bad), /another install created/);
});
