import test from 'node:test';
import assert from 'node:assert/strict';
import { loadJsx } from './tools/renderJsx.mjs';

test('REQ-651: the Edit button is bordered, readable-size, primary text on the surface', async () => {
  const m = await loadJsx('./src/components/UseCaseNameEditor.jsx');
  const cls = m.EDIT_BTN.split(' ');
  assert.ok(cls.includes('border') && cls.includes('border-border-strong'), 'has a visible outline');
  assert.ok(cls.includes('text-sm'), 'at least 14px');
  assert.ok(!cls.includes('text-xs'));
  assert.ok(cls.includes('bg-surface') && cls.includes('!text-text-primary'));
});
