import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { storyOf } from '../../src/lib/valueStory.js';
import { BANNED_VALUE_TERMS, longSentences } from '../../src/lib/plainValue.js';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'r1540r-'));
async function load(file, name) {
  const outfile = path.join(dir, `${name}.cjs`);
  await build({ stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { ${name === 'DeepValue' ? 'DeepValue' : 'default as ' + name} } from '${file}';`, resolveDir: root, loader: 'jsx', sourcefile: 'x.jsx' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
  const b = createRequire(import.meta.url)(outfile);
  return (props) => b.renderToStaticMarkup(b.createElement(b[name], props));
}
const textOf = (html) => html.replace(/<[^>]+>/g, '. ').replace(/(\.\s*){2,}/g, '. ').replace(/&amp;/g, '&');
const bannedWords = (text) => BANNED_VALUE_TERMS.filter((t) => new RegExp(`\\b${t}\\b`, 'i').test(text));

const YEARS = [{ year: 1, likely: 83156 }, { year: 2, likely: 145522 }, { year: 3, likely: 207889 }];
const story = (gross_only) => storyOf({ useCase: 'Ticket routing', noun: 'ticket', currency: 'USD', drivers: [{ id: 'cost', label: 'Cut cost' }],
  projection: { years: YEARS, net_3y: 400000, gross_3y: 500000, payback_months: 18, gross_only }, economics: gross_only ? {} : { build_cost: 120000, run_cost_per_year: 20000 } });

for (const gross_only of [false, true]) {
  test(`REQ-1540 the value story page draws no jargon and no sentence over 20 words (gross_only ${gross_only})`, async () => {
    const View = await load('./src/components/value/StepStory.jsx', 'StepStory');
    const told = story(gross_only);
    assert.ok(bannedWords(told.text).length > 0, 'the source story carries jargon, so the test can fail');
    const text = textOf(View({ page: 'draft', story: told, params: [], currency: 'USD' }));
    assert.deepEqual(bannedWords(text), [], text);
    assert.deepEqual(longSentences(text), []);
  });
}

test('REQ-1540 the deep value on a card draws no jargon, no sentence over 20 words, and the formula in plain words', async () => {
  const View = await load('./src/components/ValueBox.jsx', 'DeepValue');
  const deep = { formula: 'NPV of savings with CAGR of 4% over the payback period, driven by tickets resolved times minutes saved times cost per minute across all support teams in every region', inputs: [{ name: 'Tickets', value: 10, source: 'data' }], ramp: [0.4, 0.7, 1], cost: 4, low: 1, expected: 2, high: 3 };
  const text = textOf(View({ deep }));
  assert.deepEqual(bannedWords(text), [], text);
  assert.deepEqual(longSentences(text), []);
  assert.match(text, /yearly growth/);
  assert.equal(View({ deep: {} }), '');
});
