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

// REQ-620: a refused folder create is the reported cause; the import is not tried and the answer is not a bare "file could not be saved".
test('a refused folder create is named, not hidden behind the import failure', async () => {
  const imports = [];
  const workspace = ({ path: p, method, body }) => {
    if (p.startsWith('/api/2.0/workspace/mkdirs') && method === 'POST') return [{ error_code: 'RESOURCE_DOES_NOT_EXIST', message: 'Parent folder is missing' }, 404];
    if (p.startsWith('/api/2.0/workspace/import') && method === 'POST') { imports.push(body.path); return [{ error_code: 'RESOURCE_DOES_NOT_EXIST' }, 404]; }
    return undefined;
  };
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: [], workspace });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/docs/save`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'p@example.com' },
      body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', folder: FOLDER, name: 'Acme_a_board_pack.pdf', content_base64: PDF.toString('base64') }) });
    const body = await resp.json();
    assert.equal(resp.status, 502);
    assert.match(body.error, /folder could not be created \(HTTP 404: Parent folder is missing\)/);
    assert.deepEqual(imports, []);
  } finally { await srv.close(); }
});

// REQ-620: a refused folder create answers 403 to the browser and the workspace's own answer reaches the App log.
test('a denied folder create logs the workspace answer', async () => {
  const warned = [];
  const realWarn = console.warn;
  console.warn = (...a) => { warned.push(a.join(' ')); };
  const workspace = ({ path: p, method }) => (p.startsWith('/api/2.0/workspace/mkdirs') && method === 'POST'
    ? [{ error_code: 'PERMISSION_DENIED', message: 'No write access to the parent folder' }, 403] : undefined);
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: [], workspace });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/docs/save`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'p@example.com' },
      body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', folder: FOLDER, name: 'Acme_a_board_pack.pdf', content_base64: PDF.toString('base64') }) });
    assert.equal(resp.status, 403);
  } finally { console.warn = realWarn; await srv.close(); }
  assert.ok(warned.some((l) => /docs\/save: the workspace refused .*HTTP 403.*No write access to the parent folder/.test(l)), warned.join('\n'));
});
