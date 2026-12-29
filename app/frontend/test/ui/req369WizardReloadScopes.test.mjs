import test from 'node:test';
import assert from 'node:assert/strict';
import { pickDraft, readWizardDraft, writeWizardDraft, wizDraftKey, WIZ_STAMP } from '../../src/lib/wizardDraft.js';
import { launchTableScopeText, scopesFromObject } from '../../src/lib/tableScope.js';

// REQ-369 (live walk of rc.9: Read unticked, then a page reload, the wizard came back with the column read again): the Start wizard draft keeps the table scopes.
const T = 'c.s.orders';
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('REQ-369: the wizard draft keeps the columns left out, and the restored scope reads only the ticked columns', () => {
  const scopes = { [T]: { columns: ['id', 'brand'], rows: [] } };
  const key = wizDraftKey({ host: 'h', user: 'u' });
  const s = store();
  writeWizardDraft(key, { stamp: WIZ_STAMP, spec: pickDraft({ path: 'discover', businessName: 'X', tableScopes: scopes }), step: 'tree' }, s);
  const back = readWizardDraft(key, WIZ_STAMP, s);
  assert.ok(back && back.spec.tableScopes, 'the draft lost the table scopes');
  const restored = scopesFromObject(back.spec.tableScopes);
  assert.deepEqual(restored.problems, []);
  assert.deepEqual(JSON.parse(launchTableScopeText(restored.scopes, { tables: [T] }))[T].columns, ['id', 'brand'], 'amount stays left out after the reload');
});

test('REQ-369 (must-keep): a draft with no table scopes restores none', () => {
  assert.equal(pickDraft({ path: 'discover' }).tableScopes, undefined);
});
