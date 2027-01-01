const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const GEN = '/Workspace/Users/me@example.com/inspire_out';
const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: 'main.s.t', inspire_database_name: 'main.inspire', generation_path: GEN, table_scope: JSON.stringify({}) };
const PDF = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(600, 32)]);

test('REQ-1374: a run folder the App cannot write is saved into the App own mvp folder', async () => {
  const before = process.env.NOTEBOOK_PATH;
  process.env.NOTEBOOK_PATH = '/Workspace/Shared/inspire-app/inspire_discover';
  const imports = [];
  const workspace = ({ path: p, method, body }) => {
    const target = method === 'POST' && p.startsWith('/api/2.0/workspace/mkdirs') ? body.path : null;
    if (target && target.startsWith(GEN)) return [{ error_code: 'PERMISSION_DENIED', message: 'No write access' }, 403];
    if (p.startsWith('/api/2.0/workspace/import') && method === 'POST') return (imports.push(body.path), [{}, 200]);
    return undefined;
  };
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: [], workspace });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/docs/save`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'p@example.com' },
      body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', folder: `${GEN}/acme`, name: 'Acme_a_board_pack.pdf', content_base64: PDF.toString('base64') }) });
    const body = await resp.json();
    assert.equal(resp.status, 200, JSON.stringify(body));
    assert.equal(body.path, '/Workspace/Shared/inspire-app/mvp/docs_42/Acme_a_board_pack.pdf');
    assert.deepEqual(imports, [body.path]);
  } finally { if (before === undefined) delete process.env.NOTEBOOK_PATH; else process.env.NOTEBOOK_PATH = before; await srv.close(); }
});
