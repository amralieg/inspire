// REQ-BIG-01: a read over the 25 MiB inline cap ("Inline byte limit exceeded ... 26214400 bytes") runs again as EXTERNAL_LINKS and returns every row.
// Row proof on lib/sqlStatements.js: the real module (must-keep) and a copy with the retry removed (must-fail), same proof for both.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const LIB = path.join(__dirname, '..', 'lib');
const CAP_ERROR = 'Inline byte limit exceeded. Statements executed with disposition=INLINE can have a result size of at most 26214400 bytes';

function load(from, to) {
  if (!from) return require(path.join(LIB, 'sqlStatements.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'big01-'));
  fs.cpSync(LIB, path.join(dir, 'lib'), { recursive: true });
  const file = path.join(dir, 'lib', 'sqlStatements.js');
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(text.includes(from), 'mutation target present');
  fs.writeFileSync(file, text.replace(from, to));
  return require(file);
}

async function proof(mod) {
  const submitted = [];
  const external = [];
  const dbFetch = async (_h, _t, apiPath, options = {}) => {
    if (options.method === 'POST') {
      const body = JSON.parse(options.body);
      submitted.push(body.disposition);
      if (body.disposition === 'INLINE') return { ok: true, json: async () => ({ statement_id: 's', status: { state: 'FAILED', error: { message: CAP_ERROR } } }) };
      return { ok: true, json: async () => ({ statement_id: 's', status: { state: 'SUCCEEDED' }, manifest: { total_chunk_count: 2 }, result: { external_links: [{ chunk_index: 0, external_link: 'https://store.example/c0', next_chunk_internal_link: '/api/2.0/sql/statements/s/result/chunks/1' }] } }) };
    }
    return { ok: true, json: async () => ({ external_links: [{ chunk_index: 1, external_link: 'https://store.example/c1' }] }) };
  };
  const fetchExternal = async (url, init) => {
    external.push({ url, headers: (init && init.headers) || {} });
    return { ok: true, json: async () => (url.endsWith('c0') ? [['a'], ['b']] : [['c']]) };
  };
  const result = await mod.createExecuteSql(dbFetch, { fetchExternal })('h', 'secret-token', 'wh', 'SELECT * FROM big');
  assert.deepEqual(submitted, ['INLINE', 'EXTERNAL_LINKS']);
  assert.deepEqual(result.result.data_array, [['a'], ['b'], ['c']], 'every row of every chunk comes back');
  for (const e of external) assert.ok(!Object.keys(e.headers).some((k) => k.toLowerCase() === 'authorization'), 'the workspace token never goes to the presigned link');
}

test('REQ-BIG-01 must-keep: the real sqlStatements.js reruns an over-cap read as EXTERNAL_LINKS and joins the chunks', async () => {
  await proof(load());
});

test('REQ-BIG-01 must-fail: without the inline-cap retry the read fails with the customer error', async () => {
  const bad = load("if (!external && /Inline byte limit exceeded/i.test(errMsg) && isIdempotentSql(sql)) return", "if (false) return");
  await assert.rejects(proof(bad), /Inline byte limit exceeded|deepEqual|Expected/i);
});

test('REQ-BIG-01 must-fail: a token sent to the presigned link host is caught', async () => {
  const bad = load('await fetchExternal(link.external_link)', "await fetchExternal(link.external_link, { headers: { Authorization: `Bearer ${token}` } })");
  await assert.rejects(proof(bad), /token never goes/);
});
