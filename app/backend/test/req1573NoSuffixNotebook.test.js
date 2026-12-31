'use strict';
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { publishAgent, agentFingerprint } = require('../lib/agentPublish');

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const lib = Buffer.from('# lib\n');
const nb = () => Buffer.from(JSON.stringify({ cells: [{ cell_type: 'code', source: [`INSPIRE_LIB_SHA256 = "${sha(lib)}"\n`] }] }));

function bundle(suffix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r1573-'));
  for (const n of ['inspire_discover', 'inspire_generate']) fs.writeFileSync(path.join(dir, n + suffix), nb());
  fs.writeFileSync(path.join(dir, 'inspire_lib.py'), lib);
  return dir;
}

for (const suffix of ['.ipynb', '']) {
  test(`REQ-1573 the agent publishes from a bundle whose notebooks have suffix "${suffix}"`, async () => {
    const dir = bundle(suffix);
    const imports = [];
    const dbFetch = async (h, t, p, o = {}) => { if (o.body) imports.push(JSON.parse(o.body).path); return { ok: true, text: async () => '' }; };
    const out = await publishAgent({ dbFetch, host: 'h', token: 't', folder: '/Shared/inspire-ai', dir });
    assert.strictEqual(out.path, '/Shared/inspire-ai/inspire_discover');
    assert.ok(imports.includes('/Shared/inspire-ai/inspire_generate'));
    assert.match(agentFingerprint(dir), /^[0-9a-f]{64}$/);
  });
}

test('REQ-1573 the same notebooks give the same fingerprint with or without the suffix', () => {
  assert.strictEqual(agentFingerprint(bundle('')), agentFingerprint(bundle('.ipynb')));
});
