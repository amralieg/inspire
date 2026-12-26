// REQ-315: a table refusal falls back to schema and catalog destinations. Planted must-fail: a temp copy of the real module whose
// chain stops at the table is caught; the real module keeps the fallback.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const LIB = path.join(__dirname, '..', 'lib');
const GRANT = '`GRANT SELECT ON TABLE `main`.`s`.`orders` TO `u@example.com``'.replace(/^`|`$/g, '');
const none = { ok: true, status: 200, data: {} };
const email = { ok: true, status: 200, data: { destinations: [{ destination_id: 'owner@example.com', destination_type: 'EMAIL' }] } };
const answers = {
  'GET /api/3.0/rfa/destinations/table/main.s.orders': none,
  'GET /api/3.0/rfa/destinations/schema/main.s': none,
  'GET /api/3.0/rfa/destinations/catalog/main': email,
  'POST /api/3.0/rfa/requests': { ok: true, status: 200, data: {} },
};
const call = async (p, o = {}) => answers[`${o.method || 'GET'} ${p}`] || { ok: false, status: 404, data: {} };
const offered = async (mod) => (await mod.sendAccessRequest({ call, who: 'u@example.com', statements: [GRANT] })).sent;

test('REQ-315 must-fail: a copy of the module whose chain stops at the table offers no request', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req315-'));
  for (const f of fs.readdirSync(LIB)) fs.copyFileSync(path.join(LIB, f), path.join(dir, f));
  const file = path.join(dir, 'accessRequest.js');
  const src = fs.readFileSync(file, 'utf8');
  assert.ok(src.includes('[securable, ...parentsOf(securable)]'));
  fs.writeFileSync(file, src.replace('[securable, ...parentsOf(securable)]', '[securable]'));
  assert.equal(await offered(require(file)), false);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('REQ-315 must-keep: the real module offers the request through the catalog destination', async () => {
  assert.equal(await offered(require(path.join(LIB, 'accessRequest.js'))), true);
});
