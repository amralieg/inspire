import test from 'node:test'; import assert from 'node:assert/strict';
import { walkCatalogBrowse } from '../fixture.mjs';

const reply = (status, body) => ({ ok: status < 300, status, text: async () => JSON.stringify(body) });
const eff = (privs) => ({ privilege_assignments: [{ principal: 'sp-1', privileges: privs.map((privilege) => ({ privilege })) }] });

function workspace({ browse = false, grantStatus = 200, grantSticks = true }) {
  const calls = [];
  let has = browse;
  const fetchImpl = async (url, o = {}) => {
    const u = new URL(url); calls.push([o.method || 'GET', u.pathname, o.body ? JSON.parse(o.body) : null]);
    if (u.pathname.endsWith('/Me')) return reply(200, { userName: 'sp-1' });
    if (u.pathname.includes('/effective-permissions/')) return reply(200, eff(has ? ['USE_CATALOG', 'BROWSE'] : ['USE_CATALOG']));
    if (o.method === 'PATCH') { if (grantStatus < 300 && grantSticks) has = true; return reply(grantStatus, grantStatus < 300 ? {} : { message: 'no MANAGE' }); }
    return reply(404, {});
  };
  return { calls, fetchImpl };
}

test('REQ-1135: a walk principal without BROWSE on the scratch catalog is given it before the walk starts', async () => {
  const w = workspace({});
  const got = await walkCatalogBrowse({ host: 'https://h', token: 't', catalog: 'scratch', fetchImpl: w.fetchImpl });
  assert.deepEqual(got, { granted: true, catalog: 'scratch', principal: 'sp-1' });
  assert.deepEqual(w.calls.find((c) => c[0] === 'PATCH'), ['PATCH', '/api/2.1/unity-catalog/permissions/catalog/scratch', { changes: [{ principal: 'sp-1', add: ['BROWSE'] }] }]);
});

test('REQ-1135: BROWSE already held sends no grant; a refused or silent grant stops red before any row is walked', async () => {
  const held = workspace({ browse: true });
  assert.equal((await walkCatalogBrowse({ host: 'https://h', token: 't', catalog: 'scratch', fetchImpl: held.fetchImpl })).granted, false);
  assert.ok(!held.calls.some((c) => c[0] === 'PATCH'));
  await assert.rejects(walkCatalogBrowse({ host: 'https://h', token: 't', catalog: 'scratch', fetchImpl: workspace({ grantStatus: 403 }).fetchImpl }), /no BROWSE on catalog scratch.*HTTP 403/);
  await assert.rejects(walkCatalogBrowse({ host: 'https://h', token: 't', catalog: 'scratch', fetchImpl: workspace({ grantSticks: false }).fetchImpl }), /answered without it/);
});
