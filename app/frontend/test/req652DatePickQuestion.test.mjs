import test from 'node:test';
import assert from 'node:assert/strict';
import { loadJsx } from './tools/renderJsx.mjs';

test('REQ-652: the date picker asks a plain question with an example before listing columns', async () => {
  const m = await loadJsx('./src/components/value/StepScope.jsx');
  const facts = { date_column: 'created_at', date_candidates: [{ column: 'created_at', first: '2024-01-01', last: '2025-01-01' }, { column: 'updated_at', first: '2024-01-01', last: '2025-01-01' }] };
  const html = m.renderToStaticMarkup(m.createElement(m.DatePick, { facts, onChange() {} }));
  assert.match(html, /data-date-question=""[^>]*>Which date shows when each record happened\?/);
  assert.match(html, /For example:/);
  assert.doesNotMatch(html, />Date column</);
});
