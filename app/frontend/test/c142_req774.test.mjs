import test from 'node:test';
import assert from 'node:assert/strict';
import { orderSources, withPublicSources } from '../src/lib/macroData.js';

test('REQ-774: the five public sources are listed even when the server reports none', () => {
  const ids = orderSources(withPublicSources([])).map((s) => s.id);
  assert.deepEqual(ids, ['worldbank', 'imf', 'oecd', 'eurostat', 'undata']);
  assert.ok(withPublicSources([]).every((s) => s.configured === false));
});
test('REQ-774: a source the server reported keeps its own entry, the rest are added', () => {
  const out = withPublicSources([{ id: 'marketplace', name: 'M', configured: true }, { id: 'imf', name: 'IMF', configured: true }]);
  assert.equal(out.filter((s) => s.id === 'imf').length, 1);
  assert.equal(out.find((s) => s.id === 'imf').configured, true);
  assert.equal(out.length, 6);
});
