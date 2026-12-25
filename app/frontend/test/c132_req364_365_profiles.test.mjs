import test from 'node:test';
import assert from 'node:assert/strict';
import { sameSettings } from '../src/lib/businessProfiles.js';
import { readWizardDraft, writeWizardDraft, startDraftKey } from '../src/lib/wizardDraft.js';

// REQ-364 (Amr): Run opens a dialog offering to save the settings as a business profile. It is skipped only when the form still equals the loaded profile (sameSettings).
// REQ-365 (Amr): a picked profile restores every setting exactly; the link to the profile survives a reload so Run works with no other change.
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const spec = { params: { '00_business_name': 'Acme', '03_discovery_type': 'Deep' }, priorityChecks: { growth: true } };

test('REQ-364: an edited setting means the form differs from its profile, so Run asks to save; an untouched form does not ask', () => {
  assert.equal(sameSettings(spec, JSON.parse(JSON.stringify(spec))), true);
  assert.equal(sameSettings({ ...spec, params: { ...spec.params, '03_discovery_type': 'Light' } }, spec), false);
});

test('REQ-365: the loaded profile and every saved setting come back exactly after a reload', () => {
  const store = mem();
  const key = startDraftKey({ host: 'h' });
  const profile = { id: 'p1', name: 'Acme', spec };
  assert.equal(writeWizardDraft(key, { stamp: 's', spec, step: 'data', profile }, store), true);
  const back = readWizardDraft(key, 's', store);
  assert.deepEqual(back.spec, spec);
  assert.deepEqual(back.profile, profile);
  assert.equal(sameSettings(back.spec, back.profile.spec), true, 'unchanged restored profile runs without the question');
});

test('REQ-365 (must-exclude): a draft with no profile carries none back', () => {
  const store = mem();
  const key = startDraftKey({ host: 'h' });
  writeWizardDraft(key, { stamp: 's', spec, step: 'data' }, store);
  assert.equal(readWizardDraft(key, 's', store).profile, undefined);
});
