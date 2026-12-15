import test from 'node:test'; import assert from 'node:assert/strict';
import { routeEntry, routeSummary, ROUTE_BAR_MS } from '../routetiming.mjs';
test('routeEntry records route,ms from request timing; unmeasured is -1', () => {
  assert.equal(routeEntry('/api/inspire/plan/start', { responseEnd: 1234.6 }), '/api/inspire/plan/start,1235');
  assert.equal(routeEntry('/api/x', { responseEnd: -1 }), '/api/x,-1');
});
test('bar is 3000 ms and a route at or over it fails', () => {
  assert.equal(ROUTE_BAR_MS, 3000);
  assert.equal(routeSummary(['/api/a,100', '/api/a,3000']).pass, false);
  assert.deepEqual(routeSummary(['/api/a,100', '/api/b,2999']).over, []);
});
test('worst ms per route; unmeasured or no routes cannot pass', () => {
  assert.deepEqual(routeSummary(['/api/a,5', '/api/a,9']).table, [{ route: '/api/a', ms: 9 }]);
  assert.equal(routeSummary(['/api/a,-1']).pass, false);
  assert.equal(routeSummary([]).pass, false);
});
