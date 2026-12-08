import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// C47-CUJ-B-GAPS-G13 / REQ-652: a driver page whose plan "why" is empty still shows a plain explainer sentence (rendered to static markup).
const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'drv-why-'));
const outfile = path.join(dir, 'step.cjs');
await build({
  stdin: {
    contents: [
      "export { createElement } from 'react';",
      "export { renderToStaticMarkup } from 'react-dom/server';",
      "export { StepKind } from './src/components/valueWizard/Steps.jsx';",
    ].join('\n'),
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const lib = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const ask = (id, label, kind) => ({ id, label, kind, source: 'estimate', default: 1 });
const driver = (why) => ({ id: 'time_saved', label: 'Analyst time saved', verb: 'REDUCE COST', on: true, why,
  asks: [ask('hours_before', 'Hours per case today', 'hours'), ask('hours_after', 'Hours per case with the use case', 'hours'), ask('cost_per_hour', 'What does one analyst hour cost?', 'money')] });
const explainerFor = (why) => {
  const plan = { case_noun: 'case', drivers: [driver(why)] };
  const answers = { currency: 'USD', drivers: { time_saved: { on: true, inputs: {} } } };
  const html = lib.renderToStaticMarkup(lib.createElement(lib.StepKind, { plan, driver: plan.drivers[0], kindAt: 1, kindOf: 1, answers, yearly: null, onInput() {}, status: 'ok' }));
  return /data-step-explainer[^>]*>([^<]*)</.exec(html)[1];
};

for (const why of ['', undefined, '   ']) {
  test(`an empty driver why (${JSON.stringify(why)}) still gives a plain explainer`, () => {
    const text = explainerFor(why);
    assert.ok(text.length > 20, `explainer is ${text.length} chars`);
    assert.doesNotMatch(text, /undefined|null|\[object|\{\{|_/);
    assert.match(text, /Analyst time saved/);
  });
}
test('a given why is kept as it is', () => assert.equal(explainerFor('Fewer hours per case.'), 'Fewer hours per case.'));
