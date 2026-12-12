const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const lib = (name) => import(pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', name)).href);
const ask = (n) => ({ requirement: `ask ${n}`, status: 'not_met', part: 'notebook', evidence: 'x' });

// RC6-D-01: a vibe that kept v1 live and published v2 with unmet asks is one state: v2 is published and N asks are not met. Nothing is held.
test('v2 published by a vibe with 4 unmet asks, v1 kept live, is published and unmet, never held', async () => {
  const W = await lib('implementWizard.js');
  const C = await lib('implementControl.js');
  const latest = { use_case_id: 'N01-U01', spec_version: 2, live_version: 1, status: 'ready_with_warnings', app_url: 'https://a.example.com',
    asset_status: { app: { state: 'ready' }, checklist: [ask(1), ask(2), ask(3), ask(4)] } };
  const state = W.implementState(latest);
  assert.equal(state.group, 'unmet', 'the existing ready rule: open vibe asks are not ready, they are their own published-with-unmet group');
  assert.doesNotMatch(String(state.note || ''), /held/i);
  // D-C52-33: the card says v1 stays live (REQ-046).
  assert.equal(state.note, 'v2 is published with 4 unmet asks; v1 stays live');
  const summary = C.buildSummary([{ state, latest }]);
  assert.equal(summary.held, 0);
  assert.equal(summary.unmet, 1);
  assert.match(C.buildSummaryLines(summary).join(' '), /published, with a vibe ask not met/);
  assert.doesNotMatch(C.buildSummaryLines(summary).join(' '), /held|not published/i);
});

test('must-keep: a newer version a vibe did not publish still says held', async () => {
  const W = await lib('implementWizard.js');
  const latest = { use_case_id: 'N01-U01', spec_version: 2, live_version: 1, status: 'vibe_not_met', asset_status: { held: { reason: 'Notebook: Genie used a method the ask did not allow.' } } };
  assert.match(W.implementState(latest).note, /^Newer version held: /);
});

// RC11K-K17-02: v2 was built and published with unmet asks, but its App needs read access. The card names that hold,
// not "held: Vibe: ..." (the vibe text), and the live v1's App panel says it was built on v1, not on the newer v2.
test('K17-02: a newer version held only for App read access says so, not held with the vibe text', async () => {
  const W = await lib('implementWizard.js');
  const unread = { app: '', tables: [{ table: 'c.s.t', owner: 'Inspire', grants: ['GRANT SELECT ON TABLE c.s.t TO admins'] }] };
  const latest = {
    use_case_id: 'AI01-UC02', spec_version: 2, live_version: 1, status: 'ready_with_warnings',
    status_message: "Vibe: 'Add a column Risk Band; add a bar chart' went to the App page; v2 is published with 2 unmet asks",
    asset_status: { app: { unread }, vibes_checks: [{ ask: 'a', status: 'not_met' }, { ask: 'b', status: 'not_met' }] },
  };
  const note = W.implementState(latest).note;
  assert.doesNotMatch(note, /^Newer version held: Vibe/);
  assert.match(note, /read access/i);
  // RC11K3-K17-02: v2 was built and published as a side App; only its App read access waits, so the card never says held.
  assert.doesNotMatch(note, /held/i);
  assert.match(note, /^v2 /);
});

test('K17-02: the live v1 App panel says Built on v1 even when the newest version is v2', async () => {
  const W = await lib('implementWizard.js');
  const rows = W.appStatusRows({ ok: true, app_state: 'RUNNING', compute_state: 'ACTIVE', spec_version: 1 }, { spec_version: 2, health: 'running' });
  assert.deepEqual(rows.find(([k]) => k === 'Built on'), ['Built on', 'v1']);
});
