// REQ-631 (Amr "Red (value), Green (Discovery cost), Blue (score)"): the At stake figure and the build line's value amount wear value red, and the
// PPTX discovery-cost line wears a green that reads on the slide ground. Fail-first on dev: At stake was the warning amber, the build amount neutral,
// and the deck line the light fill green (about 2:1 on white).
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import { buildAgentPptx, agentPptxSlides } from '../src/lib/docgen/agentPptx.js';
import { contrast } from '../src/lib/docgen/designs/core.js';
import { DOC_COLORS } from '../src/lib/docgen/agentModel.js';
import { METRIC_HEX, SAVED_INK } from '../src/lib/metricStyle.js';
import { ARGS } from './c27x_fixture.mjs';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'r631-'));
await build({
  stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueBadge } from './src/components/ValueBadge.jsx'; export { RunValue } from './src/components/BuildNext.jsx';", resolveDir: root, loader: 'js' },
  bundle: true, platform: 'node', format: 'cjs', outfile: path.join(dir, 'b.cjs'), logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.js': 'jsx' },
});
const b = createRequire(import.meta.url)(path.join(dir, 'b.cjs'));
const html = (C, props) => b.renderToStaticMarkup(b.createElement(C, props));
const classOf = (h, attr) => (h.match(new RegExp(`${attr}[^>]*class="([^"]*)"|class="([^"]*)"[^>]*${attr}`)) || []).slice(1).find(Boolean) || '';

test('REQ-631: the value badge shows At stake in value red and Saved in discovery-cost green', () => {
  const h = html(b.ValueBadge, { atStake: [{ kind: 'money', unit: 'USD', amount: 2400 }], saved: [{ kind: 'money', unit: 'USD', amount: 900 }] });
  assert.match(classOf(h, 'data-value-headline="at stake"'), /\btext-db-red-fg\b/);
  assert.doesNotMatch(classOf(h, 'data-value-headline="at stake"'), /warning/);
  assert.match(classOf(h, 'data-value-headline="saved"'), /\btext-success-fg\b/); // must-keep
});

test('REQ-631: the build line amount is value red', () => {
  const row = { id: 'u1', value: { status: 'calculated', verb: 'Value at stake', currency: 'USD', amount: 2400 } };
  const h = html(b.RunValue, { row });
  assert.match(classOf(h, 'data-value-line-amount'), /\btext-db-red-fg\b/);
});

test('REQ-631: the deck discovery-cost line is green ink that reads on the slide ground; value text stays red', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const outline = agentPptxSlides(ARGS); const at = outline.findIndex((s) => s.kind === 'value');
  const xml = await zip.file(`ppt/slides/slide${at + 1}.xml`).async('string');
  const sp = (xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g) || []).find((x) => /Discovery effort saved/.test(x));
  assert.ok(sp, 'the discovery-cost line is on the value slide');
  const col = `#${sp.match(/<a:rPr[\s\S]*?<a:srgbClr val="(\w{6})"/)[1]}`;
  assert.equal(col.toUpperCase(), SAVED_INK.toUpperCase());
  assert.ok(contrast(col, `#${DOC_COLORS.page}`) >= 4.5, `${col} on the slide ground`);
  const money = (xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g) || []).filter((x) => /<a:t>\$[\d.,]+[KMB]?<\/a:t>/.test(x));
  for (const m of money) assert.equal(m.match(/<a:rPr[\s\S]*?<a:srgbClr val="(\w{6})"/)[1].toUpperCase(), METRIC_HEX.value.slice(1).toUpperCase()); // must-keep
});
