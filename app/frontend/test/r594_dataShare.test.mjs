// REQ-594g: the share of inputs read from the data is drawn with its RAG dot (ragOf('data_share') was defined but never shown).
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const model = await import('../src/lib/valueModel.js');

test('T-594-g-03: dataShareOf is the share of non-credit terms read from the data', () => {
  assert.equal(typeof model.dataShareOf, 'function');
  const terms = [{ id: 'volume', source: 'data' }, { id: 'a', source: 'input' }, { id: 'b', source: 'data' }, { id: 'c', source: 'assumption' }, { id: 'credit', source: 'input' }];
  assert.equal(model.dataShareOf(terms), 0.5);
  assert.equal(model.dataShareOf([]), 0);
});

test('T-594-g-04: ValueCharts shows the data share with a RAG dot that follows it', async () => {
  const out = `${root}/node_modules/.cache-w22-vc.cjs`;
  await build({ entryPoints: [`${root}/src/components/valueWizard/ValueCharts.jsx`], bundle: true, platform: 'node', format: 'cjs', outfile: out, loader: { '.js': 'jsx' }, jsx: 'automatic', logLevel: 'silent', external: ['react', 'react-dom'] });
  const require = createRequire(import.meta.url);
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const ValueCharts = require(out).default;
  const plan = { case_noun: 'record', groups: [{ records_per_year: 1000 }], drivers: [{ id: 'time_saved', label: 'Time saved', verb: 'REDUCE COST' }, { id: 'risk_avoided', label: 'Losses avoided', verb: 'AVOID RISK' }] };
  const yearly = (parts) => ({ currency: 'USD', total: { unit: 'USD', amount: parts.reduce((s, p) => s + p.amount, 0) }, parts });
  const parts = [{ id: 'time_saved', label: 'Time saved', verb: 'REDUCE COST', amount: 1e5 }, { id: 'risk_avoided', label: 'Losses avoided', verb: 'AVOID RISK', amount: 1e5 }];
  const html = (groups, source = 'input') => renderToStaticMarkup(React.createElement(ValueCharts, { plan: { ...plan, groups }, answers: { currency: 'USD', drivers: { time_saved: { on: true, source }, risk_avoided: { on: true, source } } }, yearly: yearly(parts) }));
  assert.match(html([{ records_per_year: 1000 }]), /data-data-share="0\.333[^"]*" data-rag="amber"/, '1 of 3 terms from data is amber');
  assert.match(html([{ records_per_year: 1000 }], 'data'), /data-data-share="1" data-rag="green"/, 'all terms from data is green');
  assert.match(html([]), /data-data-share="0" data-rag="red"/, 'nothing from data is red');
  assert.match(html([{ records_per_year: 1000 }]), /33% of the inputs read from your data/);
});
