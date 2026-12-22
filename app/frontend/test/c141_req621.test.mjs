import test from 'node:test';
import assert from 'node:assert/strict';
import { infographicFile } from '../src/lib/docgen/infographicFile.js';

test('REQ-621: the whole-catalog infographic file is named infograph, like the per use case one', () => {
  const { name } = infographicFile({ businessName: 'Acme', useCases: [{ No: 'AI1-U1', Name: 'Cut cost' }] });
  assert.equal(name, 'Acme_infograph.svg');
});
