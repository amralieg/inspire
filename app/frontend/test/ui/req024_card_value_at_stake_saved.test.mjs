import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req024-'));
const outfile = path.join(dir, 'card.cjs');
await build({
  stdin: {
    contents: [
      "export { createElement } from 'react';",
      "export { renderToStaticMarkup } from 'react-dom/server';",
      "export { default as UseCaseCard } from './src/components/UseCaseCard.jsx';",
    ].join('\n'),
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.svg': 'dataurl', '.png': 'dataurl' },
});
const lib = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const UC = { No: 'N07-U04', Name: 'Explain the weekly swing', 'Business Domain': 'Revenue' };
const render = (props) => lib.renderToStaticMarkup(lib.createElement(lib.UseCaseCard, { uc: UC, index: 0, expanded: false, onToggle: () => {}, ...props }));
const headline = (html, side) => (html.match(new RegExp(`data-value-headline="${side}"[^>]*>([^<]*)<`)) || [])[1] || '';

test('REQ-024 an MVP that never published still shows the estimated value at stake and a saved slot on the card', () => {
  const html = render({ useCaseValue: { at_stake: [], saved: [], measured: false }, yearly: { verb: 'Revenue at stake', total: { unit: 'USD', amount: 406000 } } });
  assert.doesNotMatch(html, /Not measured yet/);
  assert.match(headline(html, 'at stake'), /\$406K/);
  assert.match(html, /data-value-stake-source="estimate"/);
  assert.match(headline(html, 'saved'), /none saved yet/);
});

test('REQ-024 a card with a value estimate and no ledger row still shows at stake and saved', () => {
  const html = render({ useCaseValue: null, yearly: { verb: 'Cost at stake', total: { unit: 'USD', amount: 120000 } } });
  assert.match(headline(html, 'at stake'), /\$120K/);
  assert.match(headline(html, 'saved'), /none saved yet/);
});

test('REQ-024 a measured MVP shows its own at stake and saved, highlighted, not the estimate', () => {
  const html = render({ useCaseValue: { at_stake: [{ kind: 'money', unit: 'USD', amount: 90000 }], saved: [{ kind: 'money', unit: 'USD', amount: 30000 }], measured: true },
    yearly: { verb: 'Revenue at stake', total: { unit: 'USD', amount: 406000 } } });
  assert.match(headline(html, 'at stake'), /\$90K/);
  assert.match(headline(html, 'saved'), /\$30K/);
  assert.match(html, /data-value-headline="saved" class="[^"]*text-success-fg/);
  assert.match(html, /data-value-stake-source="measured"/);
});

test('REQ-024 a card with no value at all and no ledger row shows no badge', () => {
  assert.doesNotMatch(render({}), /data-value-badge/);
});
