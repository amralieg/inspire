const test = require('node:test');
const assert = require('node:assert/strict');
const { createSourceAccess } = require('../lib/sourceAccess');

function harness() {
  const ran = [];
  const executeSql = async (_host, token, _wh, sql) => {
    ran.push({ token, sql });
    if (/^SELECT \* FROM .* LIMIT 0$/.test(sql) && token === 'app') throw new Error('INSUFFICIENT_PERMISSIONS');
    return {};
  };
  const access = createSourceAccess({ executeSql, sqlResultToObjects: () => [], dbFetch: async () => ({ ok: false }), appToken: async () => 'app', logger: { warn() {}, log() {}, error() {} } });
  const req = { dbHost: 'h', headers: { 'x-forwarded-access-token': 'person' } };
  const spec = { config: { result_table: 'main.out.results' }, data: {} };
  return { ran, run: (samples) => access.copySamples(req, 'wh', spec, samples) };
}

test('D-COPYNAME: two samples that would land on one copy name are refused in the copy request, naming both, and nothing is created', async () => {
  const h = harness();
  await assert.rejects(h.run(['samples.x_.b', 'samples.x._b']), (err) => err.statusCode === 400
    && /samples\.x_\.b/.test(err.message) && /samples\.x\._b/.test(err.message) && /main\.out\.x___b/.test(err.message) && !/INSUFFICIENT|SQL/.test(err.message));
  assert.deepEqual(h.ran.filter((r) => /^(CREATE|GRANT)/.test(r.sql)), []);
});

test('D-COPYNAME: two samples with different copy names are both copied as <schema>__<table>', async () => {
  const h = harness();
  const out = await h.run(['samples.x.a_b', 'samples.x_a.b']);
  assert.equal(out.data.tables['samples.x.a_b'], 'main.out.x__a_b');
  assert.equal(out.data.tables['samples.x_a.b'], 'main.out.x_a__b');
});
