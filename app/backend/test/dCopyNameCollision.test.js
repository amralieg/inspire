const test = require('node:test');
const assert = require('node:assert/strict');
const { createSourceAccess } = require('../lib/sourceAccess');

function run(involved) {
  const ran = [];
  const executeSql = async (_h, token, _w, sql) => {
    ran.push(sql);
    if (/^SELECT \* FROM .* LIMIT 0$/.test(sql) && token === 'app') throw new Error('INSUFFICIENT_PERMISSIONS');
    return {};
  };
  const access = createSourceAccess({ executeSql, sqlResultToObjects: () => [], dbFetch: async () => ({ ok: false }), appToken: async () => 'app', logger: { warn() {}, log() {}, error() {} } });
  const req = { dbHost: 'h', headers: { 'x-forwarded-access-token': 'person' } };
  const spec = { config: { result_table: 'main.out.results' }, data: {} };
  return { ran, go: () => access.copySamples(req, 'wh', spec, involved) };
}

test('D-COPYNAME must-fail: two samples that would copy to one name are refused with a plain message and nothing is created', async () => {
  const h = run(['samples.a_b.c', 'samples.a.b_c']);
  await assert.rejects(h.go(), (e) => /same table name/.test(e.message) && /samples\.a_b\.c/.test(e.message));
  assert.equal(h.ran.filter((s) => /^CREATE/.test(s)).length, 0);
});

test('D-COPYNAME must-keep: two samples with different names are both copied', async () => {
  const h = run(['samples.a.c', 'samples.b.c']);
  const out = await h.go();
  assert.equal(Object.keys(out.data.tables).length, 2);
});
