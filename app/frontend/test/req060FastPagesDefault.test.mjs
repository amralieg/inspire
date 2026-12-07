// REQ-060: Storage defaults to Fast pages (Lakebase) in every access mode when the workspace supports it; Delta never wins by default.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { APP_ACCESS_CHOICES, appBackendOf, appStorageText, specWithBackend } from '../src/lib/implementWizard.js';

const available = { state: 'available', enforce: { 'main.s.orders': { enforced: true } } };
const specFor = (app_access) => ({ outputs: { app: true, app_access, app_backend: '' } });

test('every access mode (incl. Sensitive data) stores on Lakebase when available, labelled Fast pages', () => {
  assert.ok(APP_ACCESS_CHOICES.some((c) => c.id === 'user') && APP_ACCESS_CHOICES.some((c) => c.id === 'sp'));
  for (const { id } of APP_ACCESS_CHOICES) {
    const spec = specFor(id);
    assert.equal(appBackendOf(spec, available), 'lakebase', id);
    assert.equal(appStorageText(spec, available), 'Fast pages (Lakebase)', id);
    assert.equal(specWithBackend(spec, available).outputs.app_backend, 'lakebase', id);
  }
});
