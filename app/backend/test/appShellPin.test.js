'use strict';
// Guard for the stage/c42 regression from ffed7461b: app_shell.b64 must be the build inspire_lib.py pins,
// otherwise /api/inspire/implement/app-look and /lakebase answer 503 on every wizard page.
const test = require('node:test');
const assert = require('node:assert/strict');
const { appShellCatalog } = require('../lib/appShell');
test('the committed App shell embed matches the pin in the bundled agent library', () => {
  const c = appShellCatalog();
  assert.equal(c.ok, true, c.error || JSON.stringify(c));
});
