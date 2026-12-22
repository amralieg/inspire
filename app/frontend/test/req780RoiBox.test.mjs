// REQ-780 (Amr): "I never asked for an ROI box, remove this". The real ValueBox on a card shows the value and no ROI box or ROI text, even when the saved projection carries a 3-year ROI.
// Must-keep: the real src/components/ValueBox.jsx. Must-fail: a planted copy of it that adds an ROI box is caught by the same check.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
async function load(plant) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'req780-'));
  const outfile = path.join(dir, 'b.cjs');
  await build({
    stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueBox } from './src/components/ValueBox.jsx';", resolveDir: root, loader: 'jsx', sourcefile: 'e.jsx' },
    plugins: [{ name: 'plant', setup(pb) { pb.onLoad({ filter: /ValueBox\.jsx$/ }, (a) => {
      const src = readFileSync(a.path, 'utf8');
      const out = plant ? src.replace('data-value-yearly=""', 'data-roi-box="" data-value-yearly=""') : src;
      if (plant) assert.notEqual(out, src);
      return { contents: out, loader: 'jsx' };
    }); } }],
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.json': 'json' },
  });
  const b = createRequire(import.meta.url)(outfile);
  rmSync(dir, { recursive: true, force: true });
  return b;
}
const yearly = { verb: 'REDUCE COST', currency: 'USD', calculated: true, estimated: false, total: { unit: 'USD', amount: 2390000 }, parts: [], projection: { roi_3y: 2.5, payback_months: 6 } };
const markup = (b) => b.renderToStaticMarkup(b.createElement(b.ValueBox, { yearly, status: 'calculated' }));
const hasRoiBox = (html) => /data-roi-box|data-roi-empty|\bROI\b/i.test(html);

test('REQ-780 must-keep: the value box of a card with a 3-year ROI in its projection shows the value and no ROI box', async () => {
  const html = markup(await load(false));
  assert.match(html, /data-value-box/);
  assert.equal(hasRoiBox(html), false);
});

test('REQ-780 must-fail: a planted ValueBox that adds an ROI box is caught', async () => {
  assert.equal(hasRoiBox(markup(await load(true))), true);
});
