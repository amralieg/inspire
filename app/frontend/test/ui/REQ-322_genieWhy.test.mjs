import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { genieWithAppNote, withFixedApp, defaultSpecFromUseCase } from '../../src/lib/implementWizard.js';

const base = defaultSpecFromUseCase({}, { warehouseId: 'wh', inspireDatabase: 'cat.sch', sessionId: 1 });

test('REQ-322: a Genie Agent ticked next to the App says why in one line', () => {
  const fixed = withFixedApp({ ...base, outputs: { ...base.outputs, app: false, genie_space: false } });
  assert.match(genieWithAppNote(fixed.outputs), /App/);
  assert.equal(genieWithAppNote({ app: false, genie_space: true }), '');
  assert.equal(genieWithAppNote({ app: true, genie_space: false }), '');
  assert.match(readFileSync(new URL('../../src/pages/ImplementWizard.jsx', import.meta.url), 'utf8'), /data-genie-why/);
});
