// RC7W-W5-05: 8 parallel saves into one run folder each keep their own file; none overwrites another and none is a 500.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const GEN = '/Workspace/Users/me@example.com/inspire_out';
const FOLDER = `${GEN}/acme`;
const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: 'main.s.t', inspire_database_name: 'main.inspire', generation_path: GEN, table_scope: JSON.stringify({}) };
const PDF = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(600, 32)]);

test('8 parallel saves keep 8 files', async () => {
  const imports = [];
  const workspace = ({ path: p, method, body }) => (p.startsWith('/api/2.0/workspace/import') && method === 'POST' ? (imports.push(body.path), [{}, 200]) : undefined);
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: [], workspace });
  const srv = await listen(made.app);
  try {
    const names = Array.from({ length: 8 }, (_, i) => `Acme_design${i}_board_pack.pdf`);
    const replies = await Promise.all(names.map(async (name, i) => {
      const resp = await fetch(`${srv.url}/api/inspire/docs/save`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'p@example.com' },
        body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', folder: FOLDER, name, content_base64: PDF.toString('base64'), use_case_ids: [`N01-U0${i + 1}`] }) });
      return resp.status;
    }));
    assert.deepEqual(replies, Array(8).fill(200));
    assert.equal(new Set(imports).size, 8, `8 distinct files, got ${imports.join(',')}`);
  } finally { await srv.close(); }
});
