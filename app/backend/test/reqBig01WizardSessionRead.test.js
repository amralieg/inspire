const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { fetchInspireSessionWidgetRow } = require('../server');

const CAP = 'Inline byte limit exceeded: the result is larger than 26214400 bytes';

function warehouse() {
  const statements = [];
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      const { statement } = JSON.parse(raw || '{}');
      statements.push(statement);
      const wide = /\b(results_json|inspire_json)\b/.test(statement);
      res.setHeader('Content-Type', 'application/json');
      if (wide) return res.end(JSON.stringify({ statement_id: 's', status: { state: 'FAILED', error: { message: CAP } } }));
      res.end(JSON.stringify({ statement_id: 's', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: [{ name: 'session_id' }, { name: 'business_name' }] } }, result: { data_array: [['42', 'Acme']] } }));
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ statements, url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((done) => server.close(done)) })));
}

test('the MVP wizard How to build session read of a 529 use case run never selects results_json or inspire_json, so it cannot hit the 25 MiB inline limit (REQ-BIG-01)', async () => {
  const ws = await warehouse();
  try {
    const row = await fetchInspireSessionWidgetRow(ws.url, 'tok', 'wh1', 'main', 'inspire', '42');
    assert.equal(row.business_name, 'Acme');
    assert.ok(ws.statements.length >= 1);
    assert.deepEqual(ws.statements.filter((s) => /\b(results_json|inspire_json)\b/.test(s)), []);
  } finally {
    await ws.close();
  }
});
