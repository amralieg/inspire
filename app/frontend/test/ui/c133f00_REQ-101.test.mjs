// REQ-101 (c133f00): a failed build shows options (Try again, simpler technique, Build it without the App, Ask Genie, Report). Real failureChoices path.
import test from 'node:test';
import assert from 'node:assert/strict';
import { failureChoices } from '../../src/lib/implementWizard.js';

test('REQ-101: a failed build offers smaller, technique, notebook, ask and report', () => {
  const choices = failureChoices({ spec_json: { config: { profiles: { preview: { entity_cap: 100 } } } } }, { notebookUrl: 'https://x/nb' });
  assert.deepEqual(choices.map((c) => c.id), ['smaller', 'technique', 'notebook', 'ask', 'report']);
  assert.equal(choices.find((c) => c.id === 'notebook').label, 'Build it without the App');
});
