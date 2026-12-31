// REQ-459 (Amr: "Drop DBUs per use case"): no DBU read, no system.billing statement, no billing grant at install.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeApp, listen } = require('./support/implementApp');

const OWNER = ['owner', 'example.com'].join('@');
const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42';

test('REQ-459 must-fail: the usecase-dbus route answers 404 and no system.billing statement runs; the asset flags still load', async () => {
  const made = makeApp({ history: [], forwardedEmail: OWNER });
  const srv = await listen(made.app);
  try {
    assert.equal((await fetch(`${srv.url}/api/inspire/implement/usecase-dbus?${Q}`)).status, 404);
    assert.equal((await fetch(`${srv.url}/api/inspire/implement/usecase-assets?${Q}`)).status, 200);
    assert.equal(made.sqlCalls.filter((c) => /system\.billing/i.test(c.sql)).length, 0);
  } finally {
    await srv.close();
  }
});

test('REQ-459 must-keep scan: no App or installer source names system.billing, the DBU route or a billing grant', () => {
  const root = path.join(__dirname, '..', '..');
  const files = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (['node_modules', 'test', 'dist', 'docs', 'walks', 'tests'].includes(e.name)) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (/\.(js|mjs|jsx)$/.test(e.name)) files.push(full);
    }
  };
  for (const d of ['backend', 'frontend/src', 'installer']) if (fs.existsSync(path.join(root, d))) walk(path.join(root, d));
  const hits = files.filter((f) => /system\.billing|usecase-dbus|\bBILLING_TABLE\b/.test(fs.readFileSync(f, 'utf8')));
  assert.deepEqual(hits.map((f) => path.relative(root, f)), []);
});
