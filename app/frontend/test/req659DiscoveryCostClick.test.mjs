import test from 'node:test';
import assert from 'node:assert/strict';
import { loadJsx } from './tools/renderJsx.mjs';

const value = { totals: [{ currency: 'USD', amount: 1200000, calculated: 1200000, estimated: 0 }], n: 6, n_calculated: 6, n_estimated: 0, n_mvps: 2, n_docs: 3, currency: 'USD' };

test('REQ-659: the discovery cost on a run card is a button that opens its hours', async () => {
  const m = await loadJsx('./src/components/ValueTotalsPanel.jsx');
  const html = m.renderToStaticMarkup(m.createElement(m.RunValueLine, { value, className: 'mt-2', plain: true }));
  assert.match(html, /<button[^>]*data-consultant-open=""[^>]*aria-label="Discovery cost: show the hours"/);
  assert.match(html, /aria-expanded="false"/);
});
