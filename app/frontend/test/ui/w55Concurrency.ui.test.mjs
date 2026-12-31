// REQ-806 (concurrency): two browser tabs of one person, and two people, on one run stay consistent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { BUILD_IT, closeBrowser, openTab, openUi, toSummary, until } from './uiSupport.mjs';

const require = createRequire(import.meta.url);
const RP = require('../../../backend/lib/routePolicy');
const I = require('../../../backend/lib/inspireImplement');

test.after(closeBrowser);

const OWNER = 'owner@example.com';
const OTHER = 'other@example.com';
// The harness backend forwards one person; a tab names its own through x-test-person.
const asPerson = (app) => app.use((req, _res, next) => {
  if (req.headers['x-test-person']) req.headers['x-forwarded-email'] = req.headers['x-test-person'];
  next();
});

test('a double Build from two tabs of one person starts one build', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, sqlLatencyMs: 600 }, '', { mount: asPerson });
  const tabB = await openTab(ui, { person: OWNER });
  try {
    await tabB.goto('wizard');
    await Promise.all([toSummary(ui.page), toSummary(tabB.page)]);
    const answers = [];
    for (const p of [ui.page, tabB.page]) p.on('response', (r) => { if (r.url().includes('/api/inspire/implement/submit')) answers.push(r.status()); });
    // both Build buttons are found and enabled first, then pressed by a click dispatched in the page at once: a Playwright click waits for actionability tab by tab, which on a busy runner can outlast the 600 ms the first build is in flight
    const buttons = [ui.page, tabB.page].map((p) => p.getByRole('button', { name: BUILD_IT, exact: true }));
    await Promise.all(buttons.map((b) => b.waitFor({ state: 'visible' })));
    await Promise.all(buttons.map((b) => b.evaluate((el) => el.click())));
    await until(() => answers.length === 2, 'both tabs get an answer to their Build');
    assert.deepEqual([...answers].sort(), [200, 409], 'one build starts, the other is refused');
    const runs = (ui.made.state.fetches || []).filter((f) => f.path === '/api/2.1/jobs/run-now');
    assert.ok(runs.length <= 1, `${runs.length} job runs for one build`);
  } finally {
    await tabB.close();
    await ui.close();
  }
});

// The real route policy (the gate server.js puts before every changing route) over the real value-answers routes; only the warehouse is fake: an append-only answers table.
const BUILT = { session_id: 42, use_case_id: 'N01-U01', spec_version: 1, status: 'ready', created_by: OWNER, spec_json: JSON.stringify({ use_case_id: 'N01-U01', config: { warehouse_id: 'wh1' }, outputs: {} }) };
function answersTable() {
  const rows = [];
  const read = (r) => ({ use_case_id: r.use_case_id, version: r.version, answers: r.answers, yearly: r.yearly, saved_at: '2026-12-01T00:00:00Z', saved_by: r.saved_by, note: r.note });
  const statements = {
    'MAX(version)': () => ({ rows: [{ latest: rows.length ? Math.max(...rows.map((r) => r.version)) : null }] }),
    'INSERT INTO': (_sql, p) => {  const v = p.map((x) => x.value); rows.push({ use_case_id: v[1], version: Number(v[2]), answers: v[3], yearly: v[4], saved_by: v[5], note: v[6] }); return { rows: [] }; },
    'ROW_NUMBER() OVER (PARTITION BY use_case_id': () => ({ rows: rows.length ? [read(rows[rows.length - 1])] : [] }),
  };
  return { rows, statements };
}
const policy = () => RP.createRoutePolicy({
  enforce: () => true, appName: () => 'inspire-host', appDatabase: () => 'main.inspire',
  personOf: (req) => RP.forwardedPerson(req.headers), personToken: (req) => String(req.headers['x-forwarded-access-token'] || ''),
  readAcl: async () => ({ ok: false, status: 403, data: { error_code: 'PERMISSION_DENIED' } }), readMe: async () => ({ ok: true, data: {} }),
  readLauncher: async () => OWNER, runRecorded: async () => false,
  readHistory: async () => [I.parseImplementRow(BUILT)],
});
const MANUAL = (amount) => ({ answers: { manual: { amount, by: 'Owner', reason: 'agreed with finance' } } });
const put = (page, body) => page.evaluate(async (b) => {
  const r = await fetch('/api/inspire/value/answers?inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-forwarded-access-token': 't' }, body: JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}, body);
const latest = (page) => page.evaluate(async () => (await fetch('/api/inspire/value/answers?inspire_database=main.inspire&warehouse_id=wh1&session_id=42', { headers: { 'x-forwarded-access-token': 't' } })).json());

test('a value saved in tab A shows in tab B after a refresh, and two people: the other person is refused and the value stays', async () => {
  const table = answersTable();
  const ui = await openUi('wizard', { me: { userName: OWNER }, history: [BUILT], statements: table.statements, forwardedToken: 'person-token', realAnswers: true }, '', {
    mount: (app) => { asPerson(app); RP.enforceRoutePolicy(app, policy()); },
  });
  const tabB = await openTab(ui, { person: OWNER });
  const other = await openTab(ui, { person: OTHER });
  try {
    for (const t of [tabB, other]) await t.goto('wizard');
    const saved = await put(ui.page, MANUAL(1200));
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    await tabB.page.reload();
    const seen = await latest(tabB.page);
    assert.equal(seen.answers['N01-U01']?.version, 1, JSON.stringify(seen));
    assert.equal(seen.answers['N01-U01'].answers.manual.amount, 1200, 'tab B sees the value tab A saved');
    const refused = await put(other.page, MANUAL(9));
    assert.equal(refused.status, 403, JSON.stringify(refused.body));
    assert.match(refused.body.error || refused.body.message || '', /owner|App manager/i);
    assert.equal(table.rows.length, 1, 'the refused edit wrote nothing');
    assert.equal((await latest(ui.page)).answers['N01-U01'].answers.manual.amount, 1200, 'the owner value is unchanged');
  } finally {
    await other.close();
    await tabB.close();
    await ui.close();
  }
});
