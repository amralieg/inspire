const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const LIB = path.join(__dirname, '..', 'lib');
const GRANT = 'GRANT SELECT ON TABLE `main`.`s`.`orders` TO `u@example.com`';
const none = { ok: true, status: 200, data: {} };
const email = { ok: true, status: 200, data: { destinations: [{ destination_id: 'owner@example.com', destination_type: 'EMAIL' }] } };
const answers = {
  'GET /api/3.0/rfa/destinations/table/main.s.orders': { ok: false, status: 403, data: {} },
  'GET /api/3.0/rfa/destinations/schema/main.s': none,
  'GET /api/3.0/rfa/destinations/catalog/main': email,
};
const call = async (p, o = {}) => answers[`${o.method || 'GET'} ${p}`] || { ok: false, status: 404, data: {} };
const check = (mod) => mod.checkAccessRequest({ call, who: 'u@example.com', statements: [GRANT] });

function planted(from, to) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req315c-'));
  for (const f of fs.readdirSync(LIB)) fs.copyFileSync(path.join(LIB, f), path.join(dir, f));
  const file = path.join(dir, 'accessRequest.js');
  const src = fs.readFileSync(file, 'utf8');
  assert.ok(src.includes(from));
  fs.writeFileSync(file, src.replace(from, to));
  return { file, dir };
}

test('REQ-315: Request access is offered, with the catalog destination, when the table refuses and has no destination', async () => {
  const got = await check(require(path.join(LIB, 'accessRequest.js')));
  assert.equal(got.offered, true);
  assert.ok(got.destinations.some((d) => String(d.label || d).includes('owner@example.com')), JSON.stringify(got.destinations));
});

test('REQ-315 must-fail: a copy whose chain stops at the table hides Request access on the same refusal', async () => {
  const { file, dir } = planted('[securable, ...parentsOf(securable)]', '[securable]');
  const got = await check(require(file));
  fs.rmSync(dir, { recursive: true, force: true });
  assert.equal(got.offered, false);
});

test('REQ-315 call site: the access-check route calls checkAccessRequest', () => {
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'implementRoutes.js'), 'utf8'), /AR\.checkAccessRequest\(\{ call: appCall/);
});
