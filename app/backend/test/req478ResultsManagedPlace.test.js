const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

const FIRST = '_inspire_acme_n01_u01';
const MANAGED = 'main.inspire.n01_u01_s42_out';
const LINEAGE = { inspire_database: 'main.inspire', inspire_use_case_id: 'N01-U01', inspire_session_id: '42' };
const OTHER = { inspire_database: 'other.db', inspire_use_case_id: 'N01-U01', inspire_session_id: '9' };
const RIGHT = { kind: 'right', schema_name: '', value: 'CREATE_SCHEMA' };
const ME = { kind: 'me', schema_name: '', value: 'app-sp' };
const READ = { kind: 'rights', schema_name: '', value: '' };
const tagged = (schema, tags) => [{ kind: 'exists', schema_name: schema, value: '' }, ...Object.entries(tags).map(([kind, value]) => ({ kind, schema_name: schema, value }))];
const place = (rows) => I.useCaseSchemaPlace({ inspireDatabase: 'main.inspire', useCaseId: 'N01-U01', sessionId: '42', businessName: 'Acme', rows });
const schemaOf = (table) => table.split('.')[1];
const everySchema = I.useCaseSchemaCandidates('main.inspire', 'N01-U01', '42', 'Acme').map(schemaOf);

const SCENARIOS = {
  'no schema facts read': { rows: null, taken: [] },
  'nothing exists yet': { rows: [RIGHT, ME, READ], taken: [] },
  'an earlier install left the schema and Inspire holds no right on it': { rows: [...tagged(FIRST, LINEAGE), RIGHT, ME, READ], taken: [FIRST] },
  'another database made the schema': { rows: [...tagged(FIRST, OTHER), RIGHT, ME, READ], taken: [FIRST] },
  'every candidate schema is taken by another database': { rows: [...everySchema.flatMap((s) => tagged(s, OTHER)), RIGHT, ME, READ], taken: everySchema },
};

test('REQ-478: a result is only ever placed in the Inspire-managed schema or in a schema Inspire creates or already owns, never in one it cannot write to', () => {
  for (const [name, { rows, taken }] of Object.entries(SCENARIOS)) {
    const got = place(rows);
    assert.ok(['own', 'inspire'].includes(got.place), `${name}: ${JSON.stringify(got)}`);
    assert.equal(taken.includes(schemaOf(got.table)), false, `${name}: placed in a schema Inspire cannot use: ${got.table}`);
    if (got.place === 'inspire') assert.equal(got.table, MANAGED, name);
    else assert.equal(got.create, true, `${name}: a new own schema is created by Inspire`);
  }
});

test('REQ-478: no scenario puts a permission, principal or grant sentence in the note a business user reads', () => {
  for (const [name, { rows }] of Object.entries(SCENARIOS)) {
    assert.doesNotMatch(String(place(rows).note || ''), /service principal|identity go\/inspire builds as|\bSP\b|GRANT /i, name);
  }
});
