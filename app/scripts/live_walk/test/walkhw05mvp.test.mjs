import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
// REQ-1229 fail-first (hw05br4): the MVP row needs its own walker. It probes the MVP shell's /api/app, requires 200 and rejects the viewer_gate refusal text.
const src = fs.readFileSync(new URL('../walkhw05mvp.mjs', import.meta.url), 'utf8');
test('REQ-1229: the MVP walk probes /api/app and fails on 403 / the viewer_gate text', () => {
  assert.match(src, /fetch\('\/api\/app'/);
  assert.match(src, /status === 200/);
  assert.match(src, /does not list the tables/);
  assert.match(src, /id: 'REQ-1229-mvp'/);
});
