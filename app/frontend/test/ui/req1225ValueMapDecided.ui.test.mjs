// REQ-1225 (High): the value map spacing change (fix812m) must keep the decided checks results#15 (point >= 24 px, "No value" label clear of the score-0 point)
// and W65 (each point names its domain, no outline:none). Static markup of the real ValueMap component, no browser.
// Each check also runs against planted mutations of ValueMap.jsx (smaller hit circle, hidden outline, domain dropped from the label) and must catch them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const vmPath = path.join(root, 'src/components/results/ValueMap.jsx');

async function load(mutate = (s) => s) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'r1225-'));
  const outfile = path.join(dir, 'b.cjs');
  const plugin = { name: 'mutate', setup(bld) { bld.onLoad({ filter: /ValueMap\.jsx$/ }, (a) => (path.resolve(a.path) === vmPath ? { contents: mutate(readFileSync(vmPath, 'utf8')), loader: 'jsx', resolveDir: path.dirname(vmPath) } : null)); } };
  await build({
    stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueMap } from './src/components/results/ValueMap.jsx';",
      resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' }, plugins: [plugin],
  });
  const b = createRequire(import.meta.url)(outfile);
  rmSync(dir, { recursive: true, force: true });
  return (useCases) => b.renderToStaticMarkup(b.createElement(b.ValueMap, { useCases, valueTotals: { use_cases: {} } }));
}
const points = (out) => [...out.matchAll(/<circle[^>]*data-map-point[^>]*>/g)].map((m) => m[0]);

function checkResults15(render) {
  const out = render([{ No: '1', Name: 'A', Domain: 'D', _domain: 'D', inspire_score: 0 }, { No: '2', Name: 'B', _domain: 'D', inspire_score: 5 }]);
  const circles = points(out);
  assert.ok(circles.length >= 2);
  const radii = circles.map((c) => Number(/ r="([\d.]+)"/.exec(c)[1]));
  assert.ok(Math.min(...radii) >= 12, `min radius ${Math.min(...radii)}`);
  const cx0 = Math.min(...circles.map((c) => Number(/ cx="([\d.]+)"/.exec(c)[1])));
  const label = /<text x="([\d.]+)"[^>]*text-anchor="end"[^>]*>No value</.exec(out);
  assert.ok(label, 'No value axis label present');
  assert.ok(Number(label[1]) <= cx0 - Math.min(...radii), 'No value label overlaps the score-0 point');
}
function checkW65(render) {
  const circles = points(render([{ No: '1', Name: 'Alpha case', _domain: 'Orders', inspire_score: 7 }, { No: '2', Name: 'Beta case', _domain: 'Finance', inspire_score: 5 }]));
  assert.equal(circles.length, 2);
  assert.match(circles[0], /aria-label="[^"]*Orders/);
  assert.match(circles[1], /aria-label="[^"]*Finance/);
  for (const c of circles) assert.doesNotMatch(c, /outline:\s*none/);
}

test('REQ-1225 results#15 holds: unvalued points are >= 24 px and the "No value" label clears the score-0 point', async () => {
  checkResults15(await load());
});
test('REQ-1225 W65 holds: each point names its domain in text and none hides its focus outline', async () => {
  checkW65(await load());
});
test('REQ-1225 must-fail: planted mutations of the real component are caught by the same checks', async () => {
  const smallHit = await load((s) => s.replace('r={hitRadius(r)}', 'r={r}'));
  assert.throws(() => checkResults15(smallHit), /min radius/);
  const noDomain = await load((s) => s.replace(', domain ${p.domain}`', '`'));
  assert.throws(() => checkW65(noDomain));
  const hidden = await load((s) => s.replace('fill="transparent" stroke="none"', 'fill="transparent" stroke="none" style={{ outline: "none" }}'));
  assert.throws(() => checkW65(hidden));
});
