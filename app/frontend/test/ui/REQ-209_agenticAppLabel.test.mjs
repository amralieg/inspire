import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_CARD, IMPLEMENT_OUTPUTS } from '../../src/lib/implementWizard.js';

test('REQ-209: the delivery step names the App output Agentic App', () => {
  assert.equal(APP_CARD.label, 'Agentic App');
  assert.equal(IMPLEMENT_OUTPUTS.find((o) => o.id === 'app').label, 'Agentic App');
});
