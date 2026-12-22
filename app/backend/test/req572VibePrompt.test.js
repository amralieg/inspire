const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: 'main.s.t', inspire_database_name: 'main.inspire', generation_path: '/Workspace/Users/me@example.com/inspire_out', table_scope: JSON.stringify({}) };
const ENDPOINTS = { 'GET /api/2.0/serving-endpoints': [{ endpoints: [{ name: 'chat-new', state: { ready: 'READY' }, task: 'llm/v1/chat' }] }] };
const TEXTS = { 'story|exec|0': 'We found 12 use cases for Acme.' };
const VIBE = 'Warm, plain words for a board of directors';

async function send(language) {
  const asked = [];
  const workspace = ({ path: p, body }) => {
    if (!p.endsWith('/chat-new/invocations')) return undefined;
    asked.push(body);
    return [{ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ 'story|exec|0': 'x' }) } }] }, 200];
  };
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: [], workspace, responses: ENDPOINTS });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/docs/translate`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'p@example.com' }, body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', language, texts: TEXTS, vibe: VIBE }) });
    assert.equal(resp.status, 200);
  } finally { await srv.close(); }
  return asked;
}

for (const language of ['French', 'English']) {
  test(`${language}: the vibe text reaches the model call marked as the user's input that wins`, async () => {
    const asked = await send(language);
    assert.equal(asked.length, 1);
    const system = asked[0].messages[0].content;
    assert.ok(system.includes(`"${VIBE}"`));
    assert.match(system, /User input wins:[^"]*"Warm, plain words/);
    assert.deepEqual(Object.keys(JSON.parse(asked[0].messages[1].content)), Object.keys(TEXTS));
  });
}
