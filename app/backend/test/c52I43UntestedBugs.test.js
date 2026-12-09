// c52 b98 (INS-AMR-21): regression tests, named by ledger id, for bugs the coverage map listed with no test naming them.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const I = require('../lib/inspireImplement');
const { notebookParamsFromSessionForGenerateRun } = require('../lib/inspireSessionParams');
const { sanitizeInspireNotebookJobParams } = require('../lib/inspireJobParams');

const TABLE = 'main.s.orders';
const SCOPE = { [TABLE]: { columns: ['brand_name'], rows: [{ column: 'brand_name', op: '=', values: ['Tokyo Tidbits'] }] } };
const SESSION = { business_name: 'Acme', tables_str: TABLE, schemas_str: '', catalogs: '', inspire_database_name: 'main.inspire', generation_path: '/tmp/out', table_scope: JSON.stringify(SCOPE) };

test('REQ-124: an MVP Build on a Data Filters use case passes the scope check against the run picks, and still refuses a table outside them', () => {
  const sessionParams = notebookParamsFromSessionForGenerateRun(SESSION, '42');
  const params = I.implementJobParams(sessionParams, 'N01-U01', 1, '');
  assert.equal(params['01_uc_metadata'], '', 'the Implement job blanks its own picks');
  const job = sanitizeInspireNotebookJobParams(params, { scopePicks: sessionParams['01_uc_metadata'] });
  assert.deepEqual(JSON.parse(job['17_table_scope'])[TABLE].rows, SCOPE[TABLE].rows);
  const outside = notebookParamsFromSessionForGenerateRun({ ...SESSION, table_scope: JSON.stringify({ ...SCOPE, 'main.other.returns': SCOPE[TABLE] }) }, '42');
  assert.throws(() => sanitizeInspireNotebookJobParams(I.implementJobParams(outside, 'N01-U01', 1, ''), { scopePicks: outside['01_uc_metadata'] }),
    /Table scope names main\.other\.returns, which is not picked/);
});

test('REQ-C47-CUJ-C-F19: the persona grader request body carries no temperature (current chat models refuse it)', async () => {
  const { gradeBody } = await import(pathToFileURL(path.join(__dirname, '..', '..', 'scripts', 'value_persona_grade.mjs')).href);
  const body = gradeBody({ business: 'Acme' });
  assert.equal(body.messages.length, 2);
  assert.ok(!('temperature' in body), JSON.stringify(Object.keys(body)));
});
