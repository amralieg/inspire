import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
// REQ-1229 fail-first (hw05br2 run 831391511671452): the hash walk probed GET /api/app on the go/inspire App, a route only an MVP App's shell serves.
// The App answered 404 "no API route GET /api/app", the walk went red although served = built. The host App's own route is /api/health.
const src = fs.readFileSync(new URL('../walkhw05br1.mjs', import.meta.url), 'utf8');
test('REQ-1229: the hash walk probes the host App at /api/health, never /api/app', () => {
  assert.match(src, /fetch\('\/api\/health'/);
  assert.doesNotMatch(src, /fetch\('\/api\/app'/);
});
