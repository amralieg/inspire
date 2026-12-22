const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../lib/routePolicy');

const ROOT = path.join(__dirname, '..');
const FILES = ['server.js', 'implementRoutes.js', 'macroRoutes.js'];
const sourceKeys = () => FILES.flatMap((f) => P.routesInSource(fs.readFileSync(path.join(ROOT, f), 'utf8')).filter((r) => !r.dynamic).map((r) => r.key));

test('REQ-1184: every App-token route in source is audited with a stated reason (must-keep)', () => {
  const keys = sourceKeys().filter((k) => k.includes(' /api/'));
  assert.ok(keys.length > 50);
  assert.deepEqual(P.undeclaredIdentity(keys), []);
  const appRoutes = keys.filter((k) => P.identityFor(k) === 'app');
  assert.ok(appRoutes.length > 0);
  for (const k of appRoutes) assert.match(P.ROUTE_POLICY[k].why, /^[a-z][^\n]{10,}$/, k);
});

test('REQ-1184: a copy of the real table with one App route unexplained, one removed and one unknown identity is reported (must-fail planted)', () => {
  const keys = sourceKeys().filter((k) => k.includes(' /api/'));
  const [first, second, third] = keys.filter((k) => P.identityFor(k) === 'app');
  const table = { ...P.ROUTE_POLICY };
  table[first] = { ...table[first], why: '' };
  delete table[second];
  table[third] = { identity: 'both', why: 'reads everything as the App itself' };
  assert.deepEqual(P.undeclaredIdentity(keys, table), [first, second, third].sort());
});
