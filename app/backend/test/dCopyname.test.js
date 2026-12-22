const test = require('node:test');
const assert = require('node:assert/strict');
const { createSourceAccess } = require('../lib/sourceAccess');
const I = require('../lib/inspireImplement');

function access() {
  const ran = [];
  const executeSql = async (_h, token, _w, sql) => {
    ran.push(sql);
    if (/^SELECT \* FROM .* LIMIT 0$/.test(sql) && token === 'app') throw new Error('INSUFFICIENT_PERMISSIONS');
    return {};
  };
  const a = createSourceAccess({ executeSql, sqlResultToObjects: () => [], dbFetch: async () => ({ ok: false }), appToken: async () => 'app', logger: { warn() {}, log() {}, error() {} } });
  return { a, ran };
}
const req = { dbHost: 'h', headers: { 'x-forwarded-access-token': 'person' } };
const spec = { config: { result_table: 'main.out.results' }, data: {} };

test('D-COPYNAME: the copy name is <schema>__<table>', () => {
  assert.equal(I.sampleCopyTarget('main.out.results', 'samples.bakehouse.sales'), 'main.out.bakehouse__sales');
});

test('D-COPYNAME: two samples that map to one copy name are refused in plain words before anything is copied', async () => {
  const { a, ran } = access();
  await assert.rejects(a.copySamples(req, 'wh', spec, ['samples.a__b.c', 'samples.a.b__c']), (e) => /would both be copied to/.test(e.message) && !/CREATE|SELECT/.test(e.message));
  assert.ok(!ran.some((s) => /^CREATE/.test(s)));
});

test('D-COPYNAME: distinct samples are copied under their readable names', async () => {
  const { a, ran } = access();
  const out = await a.copySamples(req, 'wh', spec, ['samples.bakehouse.sales', 'samples.bakehouse.franchises']);
  assert.equal(out.data.tables['samples.bakehouse.franchises'], 'main.out.bakehouse__franchises');
  assert.ok(ran.some((s) => /bakehouse__sales/.test(s)));
});
