// REQ-803 (C47-SCALE-F1): expanding a catalog of 100 schemas reads each schema's effective permissions. The workspace answers 429 to a burst
// above its limit, so the reads must stay under it: bounded in flight, one call per schema, and the same states as an unthrottled read.
const test = require('node:test');
const assert = require('node:assert/strict');
const { schemaInspireStates } = require('../lib/spCatalogs');

const LIMIT = 8;
const SCHEMAS = Array.from({ length: 100 }, (_, i) => ({ full_name: `cat.s${String(i).padStart(3, '0')}` }));
// every 3rd schema holds USE_SCHEMA only (partly), every 7th holds nothing readable; the rest read everything
const privilegesOf = (name) => {
  const i = Number(name.slice(-3));
  if (i % 7 === 0) return [];
  return i % 3 === 0 ? ['USE_SCHEMA'] : ['USE_SCHEMA', 'SELECT'];
};
const reply = (status, body) => ({ ok: status === 200, status, text: async () => JSON.stringify(body) });

test('REQ-803: 100 schema states answer without a burst over the workspace limit, with one read per schema and the unthrottled answers', async () => {
  let inflight = 0; let peak = 0; let calls = 0; let throttled = 0;
  const dbFetch = async (host, token, url) => {
    calls += 1; inflight += 1; peak = Math.max(peak, inflight);
    try {
      await new Promise((r) => setTimeout(r, 20));
      if (inflight > LIMIT) { throttled += 1; return reply(429, {}); }
      const m = /effective-permissions\/(catalog|schema)\/([^?]+)/.exec(url);
      const name = decodeURIComponent(m[2]);
      const privs = m[1] === 'catalog' ? ['USE_CATALOG'] : privilegesOf(name);
      return reply(200, { privilege_assignments: [{ principal: 'sp', privileges: privs.map((privilege) => ({ privilege })) }] });
    } finally { inflight -= 1; }
  };
  const t0 = Date.now();
  const states = await schemaInspireStates(dbFetch, 'h', 't', 'sp', 'cat', SCHEMAS);
  assert.ok(Date.now() - t0 < 15000, `took ${Date.now() - t0} ms`);
  assert.equal(throttled, 0, `${throttled} reads answered 429 (peak in flight ${peak}, limit ${LIMIT})`);
  assert.ok(calls <= SCHEMAS.length + 1, `permission calls: ${calls}`);
  for (const s of SCHEMAS) {
    const privs = privilegesOf(s.full_name);
    assert.equal(states.get(s.full_name), privs.includes('USE_SCHEMA') && privs.includes('SELECT'), `${s.full_name}`);
  }
  assert.equal(states.size, SCHEMAS.length);
});
