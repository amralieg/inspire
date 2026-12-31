'use strict';
// C66-W09-ENOENT: a schema-mode install leaves the App to auto-publish the agent from its own folder. The workspace turns the shipped
// .ipynb into a notebook object the deployed App does not carry, so the installer writes each notebook as a plain file in agent_notebooks/.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { publishAgent, agentFilePath, agentFingerprint, notebookInfo } = require('../lib/agentPublish');

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const nb = (pin) => Buffer.from(JSON.stringify({ cells: [{ cell_type: 'code', metadata: {}, outputs: [], execution_count: null, source: [`INSPIRE_LIB_SHA256 = "${pin}"\n`] }], metadata: {}, nbformat: 4, nbformat_minor: 5 }));
const LIB = Buffer.from('# lib stand-in\n');

function appDir({ shipped, sidecar }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'c68-'));
  fs.writeFileSync(path.join(dir, 'inspire_lib.py'), LIB);
  for (const n of ['inspire_discover', 'inspire_generate']) {
    if (shipped) fs.writeFileSync(path.join(dir, `${n}.ipynb`), shipped(n));
    if (sidecar) {
      fs.mkdirSync(path.join(dir, 'agent_notebooks'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'agent_notebooks', `${n}.ipynb.json`), sidecar(n));
    }
  }
  return dir;
}
const fakeFetch = () => {
  const imports = [];
  return { imports, dbFetch: async (h, t, p, o = {}) => { if (p.endsWith('/import')) imports.push(JSON.parse(o.body)); return { ok: true, text: async () => '' }; } };
};

test('c68: with the shipped .ipynb missing, the agent publishes from the installer\'s plain-file copy (fail-first: ENOENT)', async () => {
  const dir = appDir({ sidecar: () => nb(sha(LIB)) });
  const { imports, dbFetch } = fakeFetch();
  const out = await publishAgent({ dbFetch, host: 'h', token: 't', folder: '/F', dir });
  assert.strictEqual(out.path, '/F/inspire_discover');
  assert.strictEqual(imports.length, 3);
  assert.strictEqual(sha(Buffer.from(imports[0].content, 'base64')), sha(nb(sha(LIB))));
  assert.match(agentFingerprint(dir), /^[0-9a-f]{64}$/);
});

test('c68: must keep: the shipped .ipynb is preferred when both exist', () => {
  const dir = appDir({ shipped: () => nb(sha(LIB)), sidecar: () => nb('0'.repeat(64)) });
  assert.strictEqual(agentFilePath(dir, 'inspire_discover.ipynb'), path.join(dir, 'inspire_discover.ipynb'));
  assert.strictEqual(agentFilePath(dir, 'inspire_lib.py'), path.join(dir, 'inspire_lib.py'));
});

test('c68: must keep: with neither copy the publish still fails and names the shipped path, publishing nothing', async () => {
  const dir = appDir({});
  const { imports, dbFetch } = fakeFetch();
  await assert.rejects(publishAgent({ dbFetch, host: 'h', token: 't', folder: '/F', dir }), (e) => e.code === 'ENOENT' && e.message.includes('inspire_discover.ipynb'));
  assert.strictEqual(imports.length, 0);
});

// REQ-1437: GET /api/dbc/info answered 500 "ADM-ZIP: Invalid or unsupported zip format" on an installed App, because the sidecar path ends in .ipynb.json and the route took the legacy archive branch.
test('c68: the notebook preview reads the installer\'s plain-file copy as a Jupyter notebook (fail-first: no notebookInfo, 500 on the .ipynb.json path)', () => {
  const dir = appDir({ sidecar: () => nb(sha(LIB)) });
  const file = agentFilePath(dir, 'inspire_discover.ipynb');
  assert.ok(file.endsWith('.ipynb.json'));
  const info = notebookInfo(file, 'inspire_discover.ipynb');
  assert.strictEqual(info.format, 'JUPYTER');
  assert.strictEqual(info.notebooks[0].code_cells, 1);
  assert.strictEqual(info.file, 'inspire_discover.ipynb');
});
