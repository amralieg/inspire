import test from 'node:test';
import assert from 'node:assert/strict';
import { measureRows } from '../../src/lib/measureSettings.js';
import { defaultSpecFromUseCase } from '../../src/lib/implementWizard.js';

const base = defaultSpecFromUseCase({}, { warehouseId: 'wh', inspireDatabase: 'cat.sch', sessionId: 1 });
const money = { rule: 'gains', currency: 'per_currency', value: { method: 'column', column: 'amount', currency_column: 'order_currency_code' }, statuses: ['on_hold'] };

test('REQ-068: measurement rows hold no snake_case column ids', () => {
  const rows = measureRows({ ...base, money });
  assert.ok(rows.length > 0);
  for (const r of rows) assert.ok(!/[a-z]_[a-z]/.test(r.summary), r.summary);
  assert.match(rows.find((r) => r.id === 'currency').summary, /order currency code/);
});
