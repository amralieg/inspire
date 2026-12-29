const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../lib/inspireImplement');

const RIGHT = { kind: 'right', schema_name: '', value: 'CREATE_SCHEMA' };
const ME = { kind: 'me', schema_name: '', value: 'app-sp' };
const place = (rows) => I.useCaseSchemaPlace({ inspireDatabase: 'main.inspire', useCaseId: 'N01-U01', sessionId: '42', businessName: 'Acme', rows });

test('REQ-279: without CREATE SCHEMA the GRANT is in the REQ-276 dialog payload and never in the prose', () => {
  for (const rows of [[ME], [{ kind: 'right', schema_name: '', value: 'USE_CATALOG' }, ME]]) {
    const got = place(rows);
    assert.equal(got.place, 'inspire');
    assert.ok(got.note.length > 0, 'the prose still tells the person what happened');
    assert.doesNotMatch(got.note, /GRANT/);
    assert.deepEqual(got.permission.statements, ['GRANT CREATE SCHEMA ON CATALOG `main` TO `app-sp`']);
  }
});

test('REQ-279: with CREATE SCHEMA nothing is offered, no prose and no dialog payload', () => {
  const got = place([RIGHT, ME]);
  assert.equal(got.note, '');
  assert.ok(!got.permission || !(got.permission.statements || []).length);
});

test('REQ-279: a builder grant gap puts its read-only GRANT in the dialog payload, not in the detail prose', () => {
  const rows = [
    { level: 'catalog', privilege: 'OWNER', mine: false, me: 'app-sp' }, { level: 'catalog', privilege: 'USE CATALOG', mine: true, me: 'app-sp' },
    { level: 'catalog', privilege: 'USE CATALOG', principal: 'account users', mine: true, me: 'app-sp' },
    { level: 'schema', privilege: 'OWNER', mine: false, me: 'app-sp' },
    ...['USE SCHEMA', 'CREATE TABLE', 'CREATE MODEL', 'SELECT'].map((privilege) => ({ level: 'schema', privilege, mine: true, me: 'app-sp' })),
  ];
  const got = I.outputAccess(rows, 'main.s.n01_u01_results', { builder: true }).app;
  assert.equal(got.ok, false);
  assert.doesNotMatch(got.detail, /GRANT/);
  assert.ok(got.permission.statements.length > 0 && got.permission.statements.every((s) => /^GRANT /.test(s)));
});

test('REQ-279: no test in useCaseSchema.test.js expects a GRANT inside prose (the pre-REQ-276 form)', () => {
  const src = fs.readFileSync(path.join(__dirname, 'useCaseSchema.test.js'), 'utf8');
  const proseExpectsGrant = src.split('\n').filter((l) => /\b(note|detail)\b/.test(l) && /assert\.(match|ok)\(/.test(l) && /GRANT/.test(l) && !/doesNotMatch/.test(l));
  assert.deepEqual(proseExpectsGrant, []);
});
