import test from 'node:test';
import assert from 'node:assert/strict';
import { loadJsx } from './tools/renderJsx.mjs';

const ucs = [{ id: 'AI1-UC1', 'Use Case Name': 'Alpha', 'Business Domain': 'Sales' }];

test('REQ-657: the Overview story panel draws its children and no use-case table or Excel button', async () => {
  const m = await loadJsx('./src/components/results/ResultsOverview.jsx');
  const html = m.renderToStaticMarkup(m.createElement(m.default, { panel: 'story', onPanel() {}, allUseCases: ucs, children: m.createElement('p', { id: 'summary' }, 'Executive summary') }));
  assert.match(html, /id="summary"/);
  assert.doesNotMatch(html, /<table/);
  assert.doesNotMatch(html, /Download Excel/);
  assert.doesNotMatch(html, /Alpha/);
});
