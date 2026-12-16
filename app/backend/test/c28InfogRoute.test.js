// C28 (REQ-571): POST /api/inspire/docs/infographic-pick asks the App's model for the story of one use case as an infographic
// ({scenario, title, steps, outcomes, kpi}). The reply is validated against the scenario list; junk is asked once more, then refused with 502.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: 'main.s.t', inspire_database_name: 'main.inspire', generation_path: '/Workspace/Users/me@example.com/out', table_scope: JSON.stringify({}) };
const ENDPOINTS = { 'GET /api/2.0/serving-endpoints': [{ endpoints: [{ name: 'chat-new', state: { ready: 'READY' }, task: 'llm/v1/chat' }] }] };
const BASE = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42' };
const UC = { Name: 'Predict churn', Statement: 'Customers leave without warning.', Solution: 'A model scores risk.', 'Business Value': 'Saves $2M a year.', 'Tables Involved': 'main.s.secret' };
// C29: the pick carries the 12 concepts' fields (a funnel needs its stages) in place of the c28 outcomes and kpi.
const GOOD = { scenario: 'funnel', title: 'Keep customers', steps: [{ title: 'Collect', text: 'signals' }, 'Score'], hero: { value: '$2M', label: 'a year' }, stages: [{ value: '1,000', label: 'scored' }, { value: '100', label: 'called' }] };

function harness(replies) {
  const asked = [];
  const workspace = ({ path: p, body }) => {
    if (!p.endsWith('/chat-new/invocations')) return undefined;
    asked.push(body);
    const r = replies[Math.min(asked.length - 1, replies.length - 1)];
    return [{ choices: [{ finish_reason: 'stop', message: { content: typeof r === 'string' ? r : JSON.stringify(r) } }] }, 200];
  };
  return { made: makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: [], workspace, responses: ENDPOINTS }), asked };
}
async function post(srv, body) {
  const resp = await fetch(`${srv.url}/api/inspire/docs/infographic-pick`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'p@example.com' }, body: JSON.stringify({ ...BASE, ...body }) });
  const text = await resp.text();
  let data = null; try { data = JSON.parse(text); } catch (_) { data = text; }
  return { status: resp.status, data };
}

test('a valid reply is returned as the pick; the prompt holds the use case, the vibe and the scenario list but not the tables', async () => {
  const h = harness([GOOD]);
  const srv = await listen(h.made.app);
  try {
    const r = await post(srv, { use_case: UC, vibe: 'bold and friendly', orientation: 'portrait' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.pick.scenario, 'funnel');
    assert.equal(r.data.pick.steps[1], 'Score'); // C29: steps are short strings now (no c28 {title, text})
    assert.equal(r.data.pick.stages[0].value, '1,000');
    assert.equal(h.asked.length, 1);
    const prompt = JSON.stringify(h.asked[0].messages);
    assert.ok(prompt.includes('Predict churn') && prompt.includes('bold and friendly') && prompt.includes('hub') && prompt.includes('waterfall') && prompt.includes('portrait'));
    assert.ok(!prompt.includes('main.s.secret'), 'tables are not sent to the model');
  } finally { await srv.close(); }
});

test('a chosen scenario is forced onto the reply (user input wins)', async () => {
  const h = harness([GOOD]);
  const srv = await listen(h.made.app);
  try {
    const r = await post(srv, { use_case: UC, scenario: 'timeline' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.pick.scenario, 'timeline');
    assert.ok(JSON.stringify(h.asked[0].messages).includes('timeline'));
  } finally { await srv.close(); }
});

test('a reply wrapped in prose or a code fence is read; junk is asked twice then answered 200 with the use case\'s own pick (C70)', async () => {
  const fenced = harness(['Here you go:\n```json\n' + JSON.stringify(GOOD) + '\n```']);
  const s1 = await listen(fenced.made.app);
  try { assert.equal((await post(s1, { use_case: UC })).status, 200); } finally { await s1.close(); }
  const junk = harness([{ scenario: 'nope', title: 'x', steps: [], outcomes: [] }, 'not json']);
  const s2 = await listen(junk.made.app);
  try {
    const r = await post(s2, { use_case: UC });
    assert.equal(r.status, 200, JSON.stringify(r.data)); // C70-INFOGRAPHIC-502: a model failure is a 200 with the fallback, never a 502
    assert.equal(r.data.source, 'fallback');
    assert.equal(r.data.pick.title, 'Predict churn');
    assert.ok(r.data.pick.steps.length >= 2 && r.data.pick.steps.every((x) => typeof x === 'string' && x));
    assert.equal(r.data.pick.hero.value, '$2M');
    assert.equal(junk.asked.length, 2, 'one retry');
  } finally { await s2.close(); }
});

test('bad bodies are refused without asking the model, and no model gives 503', async () => {
  const h = harness([GOOD]);
  const srv = await listen(h.made.app);
  try {
    for (const [what, body] of [['no use case', {}], ['use case not an object', { use_case: 'x' }], ['no name', { use_case: { Statement: 'x' } }], ['unknown scenario', { use_case: UC, scenario: 'zzz' }],
      ['vibe not text', { use_case: UC, vibe: 5 }], ['vibe too long', { use_case: UC, vibe: 'x'.repeat(2001) }], ['bad orientation', { use_case: UC, orientation: 'square' }]]) {
      const r = await post(srv, body);
      assert.equal(r.status, 400, `${what}: ${r.status} ${JSON.stringify(r.data).slice(0, 120)}`);
    }
    assert.equal(h.asked.length, 0);
  } finally { await srv.close(); }
  const none = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: [], responses: { 'GET /api/2.0/serving-endpoints': [{ endpoints: [] }] } });
  const s3 = await listen(none.app);
  try { assert.equal((await post(s3, { use_case: UC })).status, 503); } finally { await s3.close(); }
});

// C70-INFOGRAPHIC-502: real replies captured from three serving endpoints on a neutral use case (backend/test/fixtures/infographic_model_replies.json).
const REAL = require('./fixtures/infographic_model_replies.json');
const wire = (r) => ({ choices: [{ finish_reason: r.finish_reason, message: { content: r.content } }] });
function harnessWire(pick) {
  const asked = [];
  const workspace = ({ path: p, body }) => { if (!p.endsWith('/chat-new/invocations')) return undefined; asked.push(body); return [wire(pick(body, asked.length)), 200]; };
  return { made: makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: [], workspace, responses: ENDPOINTS }), asked };
}

for (const name of ['opus', 'gpt', 'glm']) {
  test(`a real ${name} reply is read as the pick (a list of parts with a fenced text, or plain text)`, async () => {
    const h = harnessWire(() => REAL[name]);
    const srv = await listen(h.made.app);
    try {
      const r = await post(srv, { use_case: UC });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      assert.equal(r.data.source, 'model', 'the model reply was used, not the fallback');
      assert.equal(h.asked.length, 1);
      assert.ok(r.data.pick.title && r.data.pick.steps.length >= 2);
    } finally { await srv.close(); }
  });
}

test('a reply cut by the token limit (reasoning ate it) is asked again with more room', async () => {
  const h = harnessWire((body) => (body.max_tokens > 4000 ? REAL.glm_full : REAL.glm_cut));
  const srv = await listen(h.made.app);
  try {
    const r = await post(srv, { use_case: UC });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.source, 'model');
    assert.equal(h.asked.length, 2);
    assert.ok(h.asked[1].max_tokens > h.asked[0].max_tokens);
  } finally { await srv.close(); }
});

test('an empty reply twice gives 200 with the fallback, and a chosen scenario is kept', async () => {
  const h = harnessWire(() => REAL.glm_empty);
  const srv = await listen(h.made.app);
  try {
    const r = await post(srv, { use_case: UC, scenario: 'hub' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.source, 'fallback');
    assert.equal(r.data.pick.scenario, 'hub');
  } finally { await srv.close(); }
});

test('c93 propose3: a valid model reply is parsed by the shared JSON reader, so the route answers 200 from the model, never 500 (TypeError)', async () => {
  const h = harness([GOOD]);
  const srv = await listen(h.made.app);
  try {
    const r = await post(srv, { use_case: UC });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.source, 'model');
  } finally { await srv.close(); }
});
