import test from 'node:test';
import assert from 'node:assert/strict';
import { styleChoices } from '../../src/lib/docgen/styleChoice.js';

test('REQ-526: every style is offered once, the original first, the others in their order', () => {
  const s = [{ id: 'bold' }, { id: 'original' }, { id: 'midnight' }, { id: 'bold' }, {}];
  assert.deepEqual(styleChoices(s).map((x) => x.id), ['original', 'bold', 'midnight']);
  assert.deepEqual(styleChoices(null), []);
});
