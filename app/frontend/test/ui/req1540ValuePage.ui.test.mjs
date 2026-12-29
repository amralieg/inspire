// REQ-1540, REQ-1541, REQ-1554 (option A, D-C123-1): the value page is one big number with simple tiles, the wizard asks less, and the
// outside data step shows at most three plain choices with the data team's pickers behind a closed block.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { createRequire } from 'node:module';

const root = new URL('../../', import.meta.url).pathname;
const src = (f) => readFileSync(new URL(`../../src/components/${f}`, import.meta.url), 'utf8');
const base = createRequire(import.meta.url);
const icons = new Proxy({}, { get: (_, k) => (k === '__esModule' ? false : () => null) });
const req = (id) => (id === 'lucide-react' ? icons : base(id));
const loaded = new Map();
function load(file, name) {
  const key = `${file}#${name}`;
  if (!loaded.has(key)) loaded.set(key, build({ stdin: { contents: `export { default as ${name} } from '${file}';`, resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
    bundle: true, write: false, platform: 'node', format: 'cjs', logLevel: 'silent', jsx: 'automatic', packages: 'external', tsconfigRaw: '{}', loader: { '.css': 'empty' } }).then((r) => {
    const m = { exports: {} };
    new Function('require', 'module', 'exports', r.outputFiles[0].text)(req, m, m.exports);
    const { createElement } = req('react'); const { renderToStaticMarkup } = req('react-dom/server');
    return (props) => renderToStaticMarkup(createElement(m.exports[name], props));
  }));
  return loaded.get(key);
}

// Words a person reads at the top of each step: the StepQuestion question, explainer and example, with its "For example:" lead.
// BASE is the same count on origin/dev (feb9e7a59..ea16226b7) for each page; a literal is counted, a dynamic sentence from the server is not.
const BASE = { data: 50, kinds: 42, kind: 26, market: 43, outside: 43, adjustments: 46, economics: 51, story: 42, save: 39 };
const foldWords = (id, intro = '') => src('value/StepStory.jsx').match(new RegExp(`<Fold id="${id}" title="([^"]*)"`))[1].split(/\s+/).length + intro.split(/\s+/).filter(Boolean).length;
const rampIntro = () => src('value/StepEconomics.jsx').match(/<p className="text-sm text-text-secondary">([^<]*)<\/p>/)[1];
const questions = () => {
  const out = {};
  const pick = (file, key, i) => {
    const m = [...src(file).matchAll(/<StepQuestion\s+(.*?)\/>/gs)][i][1];
    out[key] = 2 + ['question', 'explainer', 'example'].reduce((n, k) => {
      const mm = m.match(new RegExp(`${k}=(?:"([^"]*)"|\\{\`([^\`]*)\`\\})`));
      return n + (mm ? (mm[1] ?? mm[2]).replace(/\$\{[^}]*\}/g, 'x').split(/\s+/).filter(Boolean).length : 0);
    }, 0);
  };
  // order in the files: Dialog = data, market, adjustments, story; Steps = kinds, kind; Save = save; outside and economics are the story folds Market data and Ramp and cost
  ['data', 'market', 'adjustments', 'story'].forEach((k, i) => pick('CalculateValueDialog.jsx', k, i));
  out.outside = foldWords('market-data'); out.economics = foldWords('ramp-cost', rampIntro());
  pick('valueWizard/Steps.jsx', 'kinds', 0); pick('valueWizard/Steps.jsx', 'kind', 1); pick('valueWizard/StepSave.jsx', 'save', 0);
  return out;
};
test('REQ-1540 every wizard step opens with at most half the words it had on origin/dev', () => {
  const now = questions();
  for (const [k, base] of Object.entries(BASE)) assert.ok(now[k] * 2 <= base, `${k}: ${now[k]} words now, ${base} before`);
});
test('REQ-1540 the wizard has five steps in option A order and no sentence in a step question runs over 20 words', () => {
  const s = src('CalculateValueDialog.jsx');
  assert.match(readFileSync(new URL('../../src/lib/valueSteps.js', import.meta.url), 'utf8'), /VALUE_STEPS = \['Your data', 'What it is worth', 'Market factors', 'Your own items', 'Check and save'\]/);
  assert.match(s, /const STEPS = VALUE_STEPS/);
  for (const m of s.matchAll(/(?:question|explainer|example)="([^"]*)"/g)) for (const sentence of m[1].split(/(?<=[.?!])\s+/)) assert.ok(sentence.split(/\s+/).length <= 20, sentence);
});
test('REQ-1540 the formula bar uses plain labels', () => {
  const s = src('valueWizard/FormulaBar.jsx');
  for (const w of ['Value / year', 'Over 3 years', 'ramp-up']) assert.ok(!s.includes(w), w);
  for (const w of ['Value a year', 'Your own items']) assert.ok(s.includes(w), w);
});
test('REQ-1554 the outside data step shows at most 3 plain choices and keeps the pickers in a closed details block', () => {
  const s = src('value/StepMacro.jsx');
  const choices = (s.match(/data-macro-choice=/g) || []).length;
  assert.ok(choices >= 1 && choices <= 3, `choices ${choices}`);
  assert.ok(s.includes('>Skip</button>'));
  const at = s.indexOf('data-macro-details');
  const block = s.slice(at, s.indexOf('</details>', at));
  assert.ok(at > 0 && block.includes('Details for your data team') && block.includes('<MarketplacePick') && block.includes('<MarketplaceListings'), 'share, table and column pickers sit inside the details block');
  assert.ok(!/<details[^>]*\bopen\b(?!=)/.test(block.split('>')[0]) , 'the block is closed unless the person chose Marketplace');
});

const YEARLY = { currency: 'USD', total: { amount: 207889, unit: 'USD' }, projection: { years: [{ year: 1, likely: 83156 }, { year: 2, likely: 145522 }, { year: 3, likely: 207889 }], payback_months: 18, gross_only: false },
  parts: [{ id: 'cost', label: 'Cut cost', amount: 133920, inputs: [{ id: 'orders', label: 'orders', kind: 'count', value: 12400, source: 'data' }] }] };
const PLAN = { drivers: [{ id: 'cost', label: 'Cut cost' }], economic_factors: [] };
const ANSWERS = { currency: 'USD', drivers: { cost: { on: true, source: 'data' } }, economics: { build_cost: 120000, run_cost_per_year: 20000 }, plan: PLAN };
test('REQ-1541 the value page shows one big number, tiles, year bars, a trust tile and the calculation behind one link', async () => {
  const View = await load('./src/components/ValueBigNumber.jsx', 'ValueBigNumber');
  const html = View({ yearly: YEARLY, answers: ANSWERS });
  assert.equal((html.match(/data-value-big-number=/g) || []).length, 1);
  assert.match(html, /data-value-big-number[^>]*>[^<]*\$208K a year/);
  for (const t of ['payback', 'profit', 'trust']) assert.ok(html.includes(`data-value-tile="${t}"`), t);
  assert.equal((html.match(/data-value-year="/g) || []).length, 3);
  assert.match(html, /Good/);
  assert.match(html, /How we got this number/);
  assert.match(html, /Pays back in/);
  assert.match(html, /Profit over 3 years/);
  assert.ok(!/NPV|CAGR|ROI/.test(html));
});
test('REQ-1541 the big number is wired into the value panel for a saved value', () => {
  assert.match(src('MvpValuePanel.jsx'), /<ValueBigNumber yearly=/);
});
test('REQ-1541 no big number without a value', async () => {
  const View = await load('./src/components/ValueBigNumber.jsx', 'ValueBigNumber');
  assert.equal(View({ yearly: null, answers: ANSWERS }), '');
});
