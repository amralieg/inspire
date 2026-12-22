// REQ-1217 (High, C67-START-SYNC-ROUTES): a start route must not hold the page past the bar when the workspace is slow, and a cold check must wait for the
// slowest kind of read, not the sum. Row-named proof with a planted must-fail case for each (a serial read plan, a route that awaits its work) and a must-keep case on the real code.
const test = require('node:test');
const assert = require('node:assert/strict');
const U = require('../lib/ucReads');
const LB = require('../lib/launchBoard');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reply = (status, body) => ({ ok: status < 400, status, text: async () => JSON.stringify(body), json: async () => body });
const REQ = () => ({ dbHost: 'https://ws.example', dbToken: 'app-token', dbTokenKind: 'app', headers: {} });

function workspace() {
  const live = { now: new Set(), together: 0 };
  const dbFetch = async (host, token, path) => {
    const kind = path.includes('/unity-catalog/tables/') ? 'table' : 'file';
    live.now.add(kind); live.together = Math.max(live.together, live.now.size);
    await sleep(50);
    live.now.delete(kind);
    return reply(200, {});
  };
  return { dbFetch, live };
}
const reads = { tables: ['main.s.a'], files: ['/Workspace/Shared/notes'] };

// The planted bad code path: the kinds of read one after the other (what a cold check did before the overlap).
async function serialPlan(dbFetch, req, r) {
  for (const t of r.tables) await U.runReadPlan(dbFetch, req, { tables: [t] });
  for (const f of r.files) await U.runReadPlan(dbFetch, req, { files: [f] });
}
const overlapSeen = async (run) => { const w = workspace(); await run(w.dbFetch); return w.live.together; };

test('REQ-1217: the real read plan has a table read and a file read in flight together (must keep)', async () => {
  const together = await overlapSeen((f) => U.runReadPlan(f, REQ(), reads));
  assert.ok(together >= 2, `only ${together} kind of read in flight at once`);
});

// Self-check of the detector only: it can say no. The guard on ucReads itself is the must-keep above (a serial readPlan fails it, shown by mutation in app/walks/c139/c139g10.md).
test('REQ-1217: the overlap detector rejects a serial plan (detector self-check)', async () => {
  const together = await overlapSeen((f) => serialPlan(f, REQ(), reads));
  assert.equal(together, 1, 'the planted serial plan never overlaps');
});

// A start route over a handler that takes 600 ms, with the page's bound at 100 ms.
const slowHandler = async (req, res) => { await sleep(600); res.status(200).json({ ok: true }); };
const fakeRes = () => { const r = { code: null, body: null, status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; } }; return r; };
const hit = async (route) => { const res = fakeRes(); const t = Date.now(); await route({ headers: { 'x-forwarded-email': 'a@example.com' }, body: { n: 1 }, query: {} }, res); return { res, ms: Date.now() - t }; };

// The real LB.answered over a handler that takes 600 ms, with the answer bound set by the caller. Asserts what the page needs: 202 starting inside the bound, a second press joins.
async function pageIsNotHeld(boundMs, name) {
  process.env.INSPIRE_LAUNCH_ANSWER_MS = String(boundMs);
  try {
    const route = LB.answered(name, slowHandler);
    const first = await hit(route);
    assert.ok(first.ms < 400, `held ${first.ms} ms`);
    assert.equal(first.res.code, 202);
    assert.equal(first.res.body.state, 'starting');
    const again = await hit(route);
    assert.equal(again.res.body.launch_id, first.res.body.launch_id, 'the second press joins the running launch');
  } finally { delete process.env.INSPIRE_LAUNCH_ANSWER_MS; LB.board.clear(); }
}

test('REQ-1217: a slow start route answers 202 starting inside the bound and a second press joins it (must keep)', async () => {
  await pageIsNotHeld(100, 'req1217-keep');
});

test('REQ-1217: the same assertions fail on the real LB.answered when it waits for the work (answer bound above the handler time) (must fail)', async () => {
  await assert.rejects(() => pageIsNotHeld(5000, 'req1217-planted'), /held \d+ ms|202/);
});
