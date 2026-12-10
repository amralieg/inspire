import test from 'node:test'; import assert from 'node:assert/strict';
import { grantVerdict, walkerGrants, DEFAULT_FIND_CATALOG } from './find_preflight.mjs';
const asg = (...p) => ({ privilege_assignments: [{ principal: 'x', privileges: p.map((privilege) => ({ privilege })) }] });
test('default catalog is one the walker can read (b268 scan: SELECT, 124 tables)', () => assert.equal(DEFAULT_FIND_CATALOG, 'samples'));
test('USE_CATALOG + USE_SCHEMA only (the vibe_pc_insurance_v499 case) is a fixture error naming SELECT', () => {
  const v = grantVerdict(asg('USE_CATALOG', 'USE_SCHEMA')); assert.equal(v.ok, false); assert.deepEqual(v.missing, ['SELECT']);
});
test('BROWSE alone (inspire_01 as seen on 10 Dec: the Review check 403s on 2 tables) is a fixture error naming SELECT', () => {
  const v = grantVerdict(asg('USE_CATALOG', 'USE_SCHEMA', 'BROWSE')); assert.equal(v.ok, false); assert.deepEqual(v.missing, ['SELECT']);
});
test('SELECT or ALL_PRIVILEGES passes', () => { for (const p of ['SELECT', 'ALL_PRIVILEGES']) assert.equal(grantVerdict(asg('USE_CATALOG', p)).ok, true); });
test('no assignments at all is a fixture error', () => assert.equal(grantVerdict({}).ok, false));
test('walkerGrants queries the effective grants of the token principal', async () => {
  const urls = []; const f = async (u) => { urls.push(u); return u.includes('scim') ? { json: async () => ({ userName: 'sp-1' }) } : { ok: true, json: async () => asg('USE_CATALOG') }; };
  const g = await walkerGrants('https://h', 't', 'cat_x', f); assert.equal(g.ok, false); assert.match(urls[1], /effective-permissions\/catalog\/cat_x\?principal=sp-1/);
});
