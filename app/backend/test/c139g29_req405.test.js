// REQ-405 (c139g29, PRESENT): the App can call a model on any workspace the installer can, or says before launch what the admin must grant.
// The behaviour is lib/modelAccess.js (planModelAccess, called at server.js discoverModelAccess before any job exists). Each must-fail case loads a
// MUTATED copy of that module and the same behaviour checks must flag it; the must-keep case runs them on the real module.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');

const FILE = path.join(__dirname, '..', 'lib', 'modelAccess.js');
const SOURCE = fs.readFileSync(FILE, 'utf8');
const PRINCIPAL = '11111111-2222-3333-4444-555555555555';

function load(source) {
  const m = new Module(FILE, module);
  m.filename = FILE;
  m.paths = Module._nodeModulePaths(path.dirname(FILE));
  m._compile(source, FILE);
  return m.exports;
}
function mutated(from, to) {
  assert.ok(SOURCE.includes(from), `mutation anchor exists: ${from}`);
  return load(SOURCE.replace(from, to));
}

const chat = (name, id) => ({ name, id, task: 'llm/v1/chat', state: { ready: 'READY' } });
const world = (probes) => async (method, p) => {
  if (method === 'GET') return p === '/api/2.0/serving-endpoints'
    ? { ok: true, status: 200, data: { endpoints: [chat('databricks-claude-sonnet-4-6', 'id-a'), chat('databricks-gpt-oss-120b', 'id-b')] } }
    : { ok: false, status: 404, data: {} };
  const status = probes[p] ?? 200;
  return { ok: status === 200, status, data: {} };
};
const inv = (n) => `/serving-endpoints/${n}/invocations`;

// The three behaviours of the row; returns the names of the ones that fail.
async function failures(mod) {
  const out = [];
  const refused = await mod.planModelAccess({ call: world({ [inv('databricks-claude-sonnet-4-6')]: 403, [inv('databricks-gpt-oss-120b')]: 403 }), principal: PRINCIPAL });
  const grant = refused.permission && refused.permission.steps.some((s) => s.includes(PRINCIPAL) && s.includes('CAN_QUERY'));
  if (!(refused.blocked && grant)) out.push('refusal-names-the-grant');
  const answered = await mod.planModelAccess({ call: world({ [inv('databricks-claude-sonnet-4-6')]: 403 }), principal: PRINCIPAL });
  if (answered.blocked || answered.permission) out.push('answering-model-lets-run-start');
  const broken = await mod.planModelAccess({ call: world({ [inv('databricks-claude-sonnet-4-6')]: 500, [inv('databricks-gpt-oss-120b')]: 500 }), principal: PRINCIPAL });
  if (broken.blocked) out.push('error-is-not-a-refusal');
  return out;
}

test('REQ-405 must-keep: the real module names the grant on refusal, starts on an answer, and never blocks on a non-refusal error', async () => {
  assert.deepEqual(await failures(load(SOURCE)), []);
});

test('REQ-405 must-fail: a check that never treats a 403 as a refusal is caught', async () => {
  const bad = mutated("if (response.status !== 403) return { inconclusive: true, status: response.status };", 'return { inconclusive: true, status: response.status };');
  assert.ok((await failures(bad)).includes('refusal-names-the-grant'));
});

test('REQ-405 must-fail: a refusal that blocks the launch without naming the grant is caught', async () => {
  const bad = mutated('return { blocked: true, callable: null, permission: permissionFor(principal, denied, enforced, setup), setup, limited: [] };', 'return { blocked: true, callable: null, permission: null, setup, limited: [] };');
  assert.ok((await failures(bad)).includes('refusal-names-the-grant'));
});

test('REQ-405 must-fail: a launch still blocked although a model answers is caught', async () => {
  const bad = mutated('if (result.usable) return { blocked: false,', 'if (result.usable) return { blocked: true,');
  assert.ok((await failures(bad)).includes('answering-model-lets-run-start'));
});

test('REQ-405 must-fail: an error that is not a refusal being treated as one is caught', async () => {
  const bad = mutated("if (response.status !== 403) return { inconclusive", "if (response.status !== 403 && response.status !== 500) return { inconclusive");
  assert.ok((await failures(bad)).includes('error-is-not-a-refusal'));
});
