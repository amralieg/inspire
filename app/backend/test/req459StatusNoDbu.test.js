const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { makeApp, listen } = require('./support/implementApp');

const BILLING = /system\.billing|usecase-dbus|\bBILLING_TABLE\b/;
const ROOT = path.join(__dirname, '..');
const sources = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (e.name === 'node_modules' || e.name === 'test') return [];
  return e.isDirectory() ? sources(path.join(dir, e.name)) : /\.js$/.test(e.name) ? [path.join(dir, e.name)] : [];
});
const hits = (dir) => sources(dir).filter((f) => BILLING.test(fs.readFileSync(f, 'utf8')));

test('REQ-459-status: the DBU route answers 404 and the asset flags still load (must-keep)', async () => {
  const made = makeApp({ history: [] });
  const srv = await listen(made.app);
  try {
    assert.equal((await fetch(`${srv.url}/api/inspire/implement/usecase-dbus?inspire_database=main.inspire&warehouse_id=wh1&session_id=42`)).status, 404);
    assert.equal(made.sqlCalls.filter((c) => /system\.billing/i.test(c.sql)).length, 0);
  } finally {
    await srv.close();
  }
  assert.deepEqual(hits(ROOT), []);
});

test('REQ-459-status: a copy of the real useCaseAssets.js that reads system.billing is caught (must-fail planted)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r459-'));
  const copy = path.join(dir, 'useCaseAssets.js');
  fs.copyFileSync(path.join(ROOT, 'lib', 'useCaseAssets.js'), copy);
  assert.deepEqual(hits(dir), []);
  fs.appendFileSync(copy, "\nconst q = 'SELECT usage_quantity FROM system.billing.usage';\n");
  assert.deepEqual(hits(dir), [copy]);
});
