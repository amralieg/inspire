import test from 'node:test';
import assert from 'node:assert/strict';
import { failureChoices } from '../src/lib/implementWizard.js';

// REQ-101: a failed build offers options, not only retries: the same "Build it without the App" the stopped build names,
// plus a simpler technique and the person's own fix (Try again and Change choices are the panel buttons).
test('REQ-101: a failed build names Build it without the App, like a stopped build', () => {
  const choices = failureChoices({ spec_json: { config: { profiles: { preview: { entity_cap: 100 } } } } }, { notebookUrl: 'https://x/nb' });
  assert.deepEqual(choices.map((c) => c.id), ['smaller', 'technique', 'notebook', 'ask', 'report']);
  assert.equal(choices.find((c) => c.id === 'notebook').label, 'Build it without the App');
  assert.equal(choices.find((c) => c.id === 'notebook').url, 'https://x/nb');
});
