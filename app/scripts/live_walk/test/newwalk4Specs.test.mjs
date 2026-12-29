import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ROWS = ['D-147', 'D-180A', 'D-AGENT', 'D-C1', 'D-COV-1A', 'D-EXEC-5A', 'D-FIRSTREAD', 'D-FIT', 'D-GENIE322', 'D-KEEP', 'D-KEYLIKE', 'D-LABEL209', 'D-LIVE', 'D-NESTGROUP', 'D-OWNSCHEMA', 'D-PATCH-6A', 'D-SL-14', 'D-SL-9A', 'D-UPDATED', 'D-WHERE', 'D-c20-02', 'D-c20-03', 'D-uae-02', 'D-uae-03', 'REQ-005', 'REQ-009', 'REQ-012', 'REQ-013', 'REQ-014', 'REQ-015', 'REQ-016', 'REQ-017', 'REQ-018', 'REQ-021', 'REQ-023', 'REQ-026', 'REQ-036', 'REQ-040', 'REQ-041', 'REQ-042', 'REQ-047', 'REQ-049', 'REQ-050', 'REQ-051', 'REQ-052', 'REQ-055', 'REQ-056', 'REQ-059', 'REQ-060b', 'REQ-061', 'REQ-063', 'REQ-068', 'REQ-076', 'REQ-078/096/451-status_(FX-34b)', 'REQ-081'];
const src = readFileSync(new URL('../walknewwalk4.mjs', import.meta.url), 'utf8');

test('walknewwalk4 has one step per row id', () => {
  const ids = [...src.matchAll(/^step\('([^']+)'/gm)].map((m) => m[1]);
  assert.deepEqual([...ids].sort(), [...ROWS].sort());
  assert.equal(new Set(ids).size, ids.length);
});
