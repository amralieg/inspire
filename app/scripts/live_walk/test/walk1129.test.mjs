import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec, refusedChecks } from '../walk1129.mjs';
const seen = (status) => `<script>performance.getEntriesByType=()=>[{name:'http://app.test/api/run/check',responseStatus:${status}}]</script><p>Discover</p>`;
dryRunSuite(test, assert, spec, seen(200), [['the run check answers 403', seen(403)]], { session: '1' });
test('REQ-1129: refusedChecks keeps only 403 on the run check path', () => {
  assert.equal(refusedChecks([{ name: 'x/api/run/check', responseStatus: 403 }, { name: 'x/api/run/check', responseStatus: 200 }, { name: 'x/api/other', responseStatus: 403 }]).length, 1);
});
