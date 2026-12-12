// C65 wk3 (REQ-C47-005): whatever the person types in a vibe or description box outranks every default, score and AI opinion.
// Each test builds the prompt or request a box feeds, shows the typed text reaches it unchanged, and that it wins over a conflicting default
// (the model's own scenario pick, the default tone, the use case's own vibes list, a built-in rule).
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

const TYPED = 'Make it dark, loud & "bold" - audience: the board <3';

test('REQ-C47-005 infographic: the typed style note reaches the user message verbatim, the system prompt says user input wins, and the typed concept beats the model pick', async () => {
  const h = harness([GOOD]); // the model answers "funnel" on its own
  const srv = await listen(h.made.app);
  try {
    const r = await post(srv, { use_case: UC, vibe: TYPED, scenario: 'timeline', orientation: 'portrait' });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.pick.scenario, 'timeline', 'the typed concept replaces the model pick (funnel)');
    const [system, user] = h.asked[0].messages;
    assert.match(system.content, /User input wins: if a style note or a chosen concept is given, follow it/);
    assert.ok(user.content.includes(`Style note from the user (tone, emphasis, audience): ${TYPED}`), 'the typed text is in the request, character for character');
    assert.ok(system.content.includes('The user chose the concept "timeline"'), 'the system prompt names the typed concept');
    const none = harness([GOOD]); const s2 = await listen(none.made.app);
    try { await post(s2, { use_case: UC }); assert.ok(!JSON.stringify(none.asked[0].messages).includes('Style note from the user'), 'no typed text: no style note line'); } finally { await s2.close(); }
  } finally { await srv.close(); }
});

test('REQ-C47-005 docs: the typed "Vibe your docs" text is one wording line in the translate prompt, whitespace folded, cut only at 1000 characters', () => {
  const { vibeLine } = require('../lib/docTranslate');
  assert.ok(vibeLine(`  ${TYPED}\n\n  `).includes(`"${TYPED}"`), 'typed text kept whole');
  assert.match(vibeLine(TYPED), /never changes the keys, names or numbers/, 'it guides wording only');
  assert.equal(vibeLine('   '), '', 'a blank box adds nothing');
  const long = vibeLine('x'.repeat(1500)); assert.equal(long.match(/x+/)[0].length, 1000);
});

test('REQ-C47-005 app feedback: the owner\'s typed vibes go into the prompt untouched and the system prompt ranks them above the guidance', () => {
  const { vibePrompt } = require('../lib/appFeedback');
  const vibes = ['Keep the table sorted by value, never by score', TYPED];
  const [system, user] = vibePrompt({ useCaseId: 'AI1-UC1', useCase: { Name: 'Predict churn' }, page: null, vibes, statuses: {}, feedback: { section: 'Value', text: 'Sort by score please' } });
  assert.match(system.content, /supreme authority\. The vibes they already wrote and the use case they defined outrank every other guidance here/);
  assert.match(system.content, /their directive wins without exception/);
  const block = /<vibes>\n([\s\S]*?)\n<\/vibes>/.exec(user.content)?.[1];
  assert.equal(block, vibes.join('\n'), 'the owner\'s vibes are in the request unchanged, in order');
});

test('REQ-C47-005 value description: the typed description is sent word for word and the system prompt makes it win over the guidance', () => {
  const { describeMessages } = require('../lib/moneyDescribe');
  const typed = 'each lost booking costs 120, ignore the unit_price column';
  const [system, user] = describeMessages({ text: typed, columns: ['unit_price', 'quantity'], currencyColumn: '' });
  assert.match(system.content, /The user directive in the description WINS without exception over any guidance you were given/);
  assert.ok(user.content.includes(`Description: ${typed}`));
});

test('REQ-571 teaching the AI: the infographic prompt teaches every concept (when it fits, its fields, what is required) and the hard rules (no tables, no invented numbers, short lines)', async () => {
  const { buildMessages, SCENARIOS, LIMITS } = await import('../lib/infographicPick.mjs');
  assert.ok(SCENARIOS.length >= 10, `${SCENARIOS.length} concepts`);
  const [system] = buildMessages({ useCase: UC });
  for (const s of SCENARIOS) {
    assert.ok(system.content.includes(`- ${s.id} (${s.name}): fits when ${s.when}`), `concept ${s.id} is taught with when it fits`);
    for (const r of s.required) assert.ok(system.content.includes(r), `${s.id}: required field ${r}`);
  }
  assert.match(system.content, /never a table, column, SQL or technical name/);
  assert.match(system.content, /never invent a number/);
  assert.ok(system.content.includes(`title ${LIMITS.title}`) && system.content.includes(`each step ${LIMITS.step}`), 'the length limits are told');
  assert.match(buildMessages({ useCase: UC, orientation: 'landscape' })[0].content, /The page is landscape/);
});
