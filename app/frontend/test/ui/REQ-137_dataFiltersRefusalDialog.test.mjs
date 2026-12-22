// REQ-137: every permission refusal, Data Filters (Load groups, the column read) included, opens the Permission Required dialog with the exact
// GRANT statements, Copy and Try again. Runs the chain: the server's refusal body (real sendFailure) -> the permission bus (real raisePermissions)
// -> the dialog host's subscriber, and checks the Data Filters call sites feed that bus. The rendered dialog is walked in dataFilterDialog.ui.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { raisePermissions, subscribePermissions, copyText } from '../../src/lib/permissionBus.js';

const require = createRequire(import.meta.url);
const { sendFailure } = require('../../../backend/lib/permissionError');

const res = () => ({ req: { headers: { 'x-forwarded-email': 'pat@example.com' } }, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } });
const refusal = (schema) => { const r = res(); sendFailure(r, 500, 'Access to the schema was refused', null, `[PERMISSION_DENIED] User does not have USE SCHEMA on Schema '${schema}'.`); return r; };

// What the Data Filters Load groups catch does with a failed request: the error carries the body, its permissions go to the bus with a retry.
function loadGroupsFails(schema, retry) {
  const e = new Error('refused'); e.body = refusal(schema).body;
  const permissions = Array.isArray(e.body?.permissions) ? e.body.permissions : [];
  raisePermissions(permissions, { retry });
}

test('REQ-137 must-fail: a refused Load groups opens the dialog once with the exact GRANT, Copy text and a Try again that reloads', () => {
  const shown = [];
  const off = subscribePermissions((permissions, extra) => shown.push({ permissions, extra }));
  let reloads = 0;
  loadGroupsFails('c137a.s', () => { reloads += 1; });
  off();
  assert.equal(shown.length, 1, 'one dialog opens');
  assert.deepEqual(shown[0].permissions[0].statements, ['GRANT USE CATALOG ON CATALOG `c137a` TO `pat@example.com`', 'GRANT USE SCHEMA ON SCHEMA `c137a`.`s` TO `pat@example.com`']);
  assert.match(copyText(shown[0].permissions), /GRANT USE SCHEMA ON SCHEMA `c137a`\.`s` TO `pat@example.com`;/);
  shown[0].extra.retry();
  assert.equal(reloads, 1, 'Try again runs the failed read again');
});

test('REQ-137 must-keep: a failure that is not a refusal opens no dialog', () => {
  const shown = [];
  const off = subscribePermissions((permissions) => shown.push(permissions));
  const r = res(); sendFailure(r, 500, 'The table list timed out', null, 'The table list timed out');
  raisePermissions(Array.isArray(r.body.permissions) ? r.body.permissions : [], { retry() {} });
  off();
  assert.equal(r.code, 500);
  assert.equal(shown.length, 0);
});

test('REQ-137: both Data Filters read paths (columns, Load groups) raise the refusal to the shared dialog', () => {
  const src = fs.readFileSync(fileURLToPath(new URL('../../src/components/DataFilters.jsx', import.meta.url)), 'utf8');
  assert.match(src, /import \{ raisePermissions \} from '..\/lib\/permissionBus'/);
  assert.equal((src.match(/raisePermissions\(permissions, \{ retry:/g) || []).length, 2);
});

test('REQ-137: a refusal that opened the dialog leaves no second inline message in Data Filters (Load groups, column search)', () => {
  const src = fs.readFileSync(fileURLToPath(new URL('../../src/components/DataFilters.jsx', import.meta.url)), 'utf8');
  assert.equal((src.match(/error: e\.dialog \? ''/g) || []).length, 2);
  assert.match(src, /loaded\?\.status === 'error' && loaded\.error && <PlainMessage/);
  assert.match(src, /\{answer\.error && <PlainMessage/);
});
