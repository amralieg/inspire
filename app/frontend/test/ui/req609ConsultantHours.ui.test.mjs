// REQ-609: the Review run header lets the user see and edit the consultation cost breakdown: "Work go/inspire did" table (use cases, MVPs, documents x hours each),
// a rate, Reset to typical, Save for all runs, and the total counted from the run's own counts (32 x 6 + 0 x 80 + 1 x 16 = 208 hours).
// Static markup of the real ConsultantHours component (no browser). must-fail: planted mutations of the component and of the hours formula are caught by the same check.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const files = { comp: path.join(root, 'src/components/ConsultantHours.jsx'), lib: path.join(root, 'src/lib/consultantSaved.js') };

async function load(mutations = {}) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'r609-'));
  const outfile = path.join(dir, 'b.cjs');
  const plugin = { name: 'mutate', setup(b) {
    b.onLoad({ filter: /(ConsultantHours\.jsx|consultantSaved\.js)$/ }, (a) => {
      const p = path.resolve(a.path);
      const key = Object.keys(files).find((k) => files[k] === p);
      if (!key) return null;
      return { contents: (mutations[key] || ((s) => s))(readFileSync(p, 'utf8')), loader: key === 'comp' ? 'jsx' : 'js', resolveDir: path.dirname(p) };
    });
  } };
  await build({
    stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { ConsultantHours } from './src/components/ConsultantHours.jsx';",
      resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' }, plugins: [plugin],
  });
  const m = createRequire(import.meta.url)(outfile);
  rmSync(dir, { recursive: true, force: true });
  return (counts) => m.renderToStaticMarkup(m.createElement(m.ConsultantHours, { counts }));
}
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function checkBreakdown(render) {
  const out = render({ use_cases: 32, mvps: 0, docs: 1 });
  const t = text(out);
  for (const label of ['Use cases written', 'MVPs built', 'Documents written', 'Reset to typical', 'Save for all runs']) assert.ok(t.includes(label), `${label} shown`);
  assert.equal((out.match(/<input type="number"[^>]*aria-label="Hours for each/g) || []).length, 3, 'one editable hours input per kind');
  assert.match(out, /aria-label="Rate per hour"/);
  assert.match(t, /Use cases written 32 192 /);
  assert.match(t, /MVPs built 0 0 /);
  assert.match(t, /Documents written 1 16 /);
  assert.match(t, /Total 208 hours/);
}

test('REQ-609: the hours table shows the run counts, editable hours each, Reset to typical, Save for all runs and the 208-hour total', async () => {
  checkBreakdown(await load());
});

test('REQ-609 must-fail: planted mutations of the component and of the hours formula are caught', async () => {
  const cases = [
    ['hours not editable', { comp: (s) => s.replace(/<input type="number" min="1" aria-label=\{`Hours for each[\s\S]*?className=\{inputCls\} \/>/, '<span />') }],
    ['no save button', { comp: (s) => s.replace('Save for all runs', '') }],
    ['no reset', { comp: (s) => s.replace('Reset to typical', '') }],
    ['total ignores documents', { lib: (s) => s.replace(' + n(counts.docs) * c.hours_per_doc', '') }],
    ['total counts mvps by use cases', { lib: (s) => s.replace('n(counts.mvps) * c.hours_per_mvp', 'n(counts.use_cases) * c.hours_per_mvp') }],
  ];
  for (const [name, mut] of cases) {
    const mutated = await load(mut);
    assert.throws(() => checkBreakdown(mutated), undefined, name);
  }
});
