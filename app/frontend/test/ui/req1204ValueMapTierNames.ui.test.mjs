import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;

async function load() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'r1204-'));
  const outfile = path.join(dir, 'b.cjs');
  await build({
    stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueMap } from './src/components/results/ValueMap.jsx';",
      resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
  });
  const b = createRequire(import.meta.url)(outfile);
  rmSync(dir, { recursive: true, force: true });
  return (useCases, valueTotals) => b.renderToStaticMarkup(b.createElement(b.ValueMap, { useCases, valueTotals }));
}

const attr = (s, k) => Number(new RegExp(` ${k}="(-?[\\d.]+)"`).exec(s)[1]);
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

test('REQ-1204: no use case tag lands on a tier name down the left axis of the rendered value map', async () => {
  const render = await load();
  const ids = Array.from({ length: 36 }, (_, i) => `AI001UC${String(i + 1).padStart(3, '0')}`);
  const cases = ids.map((No, i) => ({ No, Name: `Case ${i + 1}`, _domain: 'D', inspire_score: i === 0 ? 10 : 0 }));
  const valueTotals = { use_cases: Object.fromEntries(ids.map((id, i) => [id, { status: 'ok', amount: 1000 * (i + 1) ** 2, currency: 'USD' }])) };
  const out = render(cases, valueTotals);
  const names = [...out.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="12" fill="[^"]*">(Invest|Plan|Build|Park|[A-Za-z ]+)<\/text>/g)]
    .filter((m) => Number(m[1]) < 100).map((m) => [Number(m[1]), Number(m[2]) - 12, Number(m[1]) + m[3].length * 7.5, Number(m[2]) + 4]);
  assert.ok(names.length >= 4, `tier names found: ${names.length}`);
  const tags = [...out.matchAll(/<text[^>]*data-map-label="[^"]*"[^>]*>[^<]*<\/text>/g)].map((m) => m[0]);
  assert.ok(tags.length >= 30, `tags rendered: ${tags.length}`);
  for (const t of tags) {
    const x = attr(t, 'x'), y = attr(t, 'y'), w = />([^<]*)</.exec(t)[1].length * 7.5 + 4;
    const box = [x - w / 2, y - 12, x + w / 2, y + 2];
    for (const n of names) assert.ok(!hit(box, n), `tag ${t} overlaps a tier name`);
  }
});
