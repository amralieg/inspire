import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const load = async (name) => {
  const dir = mkdtempSync(path.join(root, 'node_modules', '.r1541-'));
  await build({ entryPoints: [path.join(root, 'src/components/valueWizard', name)], bundle: true, platform: 'node', format: 'cjs', outfile: path.join(dir, 'b.cjs'), logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.js': 'jsx' }, packages: 'external' });
  return createRequire(import.meta.url)(path.join(dir, 'b.cjs')).default;
};
const { createElement: h } = createRequire(import.meta.url)('react');
const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server');

const driver = { id: 'time_saved', asks: [{ id: 'events_per_year', label: 'times a year', source: 'typed' }, { id: 'hours_saved', label: 'hours saved', source: 'typed' }, { id: 'cost_per_hour', label: 'cost an hour', source: 'typed' }] };
const inputs = { events_per_year: 8352, hours_saved: 2, cost_per_hour: 104 };
const MONEY = { AED: /AED\s?104|104\s?AED/, SAR: /SAR\s?104|104\s?SAR/, CHF: /CHF\s?104|104\s?CHF/, USD: /\$104/ };
const boxes = (html) => [...html.matchAll(/data-diagram-input="(\d+)"[^>]*>([^<]*)</g)].map((m) => m[2]);

test('REQ-1541: every formula box keeps its number, and a money box keeps its currency, in every currency', async () => {
  const Line = await load('FormulaLine.jsx');
  const Diagram = await load('FormulaDiagram.jsx');
  for (const [currency, money] of Object.entries(MONEY)) {
    const yearly = { currency, total: { unit: currency, amount: 1737216 }, parts: [{ id: 'time_saved', amount: 1737216 }] };
    for (const html of [renderToStaticMarkup(h(Line, { driver, answers: { currency, drivers: { time_saved: { on: true, inputs } } }, yearly, status: 'ok' })), renderToStaticMarkup(h(Diagram, { driver, inputs, currency, amount: 'X' }))]) {
      const b = boxes(html);
      assert.equal(b.length, 3, `${currency}: three boxes`);
      assert.match(b[0], /^8,352$/, `${currency}: count box`);
      assert.match(b[1], /^2$/, `${currency}: hours box`);
      assert.match(b[2], money, `${currency}: money box "${b[2]}" holds the number and the code`);
      assert.doesNotMatch(b[2], /an hour/, `${currency}: the box is the number, the words stay in the label`);
      assert.match(html, /aria-label="[^"]*an hour[^"]*"/, `${currency}: the full sentence stays readable`);
    }
  }
});
