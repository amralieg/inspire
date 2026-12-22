import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { APP_EXPERIENCE_CHOICES, APP_EXPERIENCE_DEFAULT, experienceTag, experienceOf } from '../../src/lib/implementWizard.js';

test('REQ-391: Classic UI is the one default, Agentic is not, and the backend default agrees', () => {
  assert.equal(APP_EXPERIENCE_DEFAULT, 'ui');
  assert.equal(experienceTag('agentic'), '');
  assert.equal(experienceOf(undefined), 'ui');
  const tagged = APP_EXPERIENCE_CHOICES.filter((c) => /\(default\)/.test(c.label)).map((c) => c.id);
  assert.deepEqual(tagged, ['ui']);
  const backend = readFileSync(new URL('../../../backend/lib/inspireImplement.js', import.meta.url), 'utf8');
  assert.match(backend, new RegExp(`IMPLEMENT_APP_EXPERIENCE_DEFAULT = '${APP_EXPERIENCE_DEFAULT}'`));
});
