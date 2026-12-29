import test from 'node:test';
import assert from 'node:assert/strict';
const { STEPS } = await import('../nw7Steps.mjs');
const ROWS = ['REQ-377','REQ-384','REQ-386','REQ-390','REQ-394','REQ-395','REQ-401','REQ-404','REQ-413','REQ-419','REQ-440','REQ-441-status','REQ-448/454-status_(FX-46_W17_D13/D19/D20)','REQ-448/454-status_(FX-48+48b_W17_D42)','REQ-452-status','REQ-460-status','REQ-486','REQ-490','REQ-493','REQ-494','REQ-496','REQ-496b','REQ-497','REQ-533','REQ-534','REQ-535','REQ-536','REQ-540','REQ-552','REQ-563','REQ-564','REQ-580','REQ-593c','REQ-593d','REQ-593f','REQ-593g','REQ-595c','REQ-595d','REQ-595e','REQ-614','REQ-624','REQ-647','REQ-648','REQ-751','REQ-757-c27','REQ-770','REQ-786','REQ-789','REQ-791','REQ-AUD-03','REQ-AUD-04','REQ-AUD-06','REQ-AUD-10','REQ-AUD-13','REQ-BIG-01'];
test('NEWWALK-7: every row id has exactly one walk spec with a function', () => {
  const ids = STEPS.map((s) => s.req);
  assert.deepEqual([...ROWS].sort(), [...ids].sort());
  assert.equal(new Set(ids).size, ids.length);
  for (const s of STEPS) assert.equal(typeof s.fn, 'function', s.req);
});
test('NEWWALK-7: a spec without its inputs reports BLOCKED, never PASS', async () => {
  const s = STEPS.find((x) => x.req === 'REQ-AUD-13');
  const r = await s.fn({ page: {}, vp: 'desktop' });
  assert.equal(r.ok, false); assert.match(r.evidence, /^BLOCKED: pass --diag-listing/);
});
