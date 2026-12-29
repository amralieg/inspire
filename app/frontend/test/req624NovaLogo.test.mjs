import test from 'node:test';
import assert from 'node:assert/strict';
import { NOVA_SVG } from '../src/lib/brand.js';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { storyPage } from '../src/lib/docgen/designs/infog/useCase.js';
import { ARGS, ROWS } from './c27x_fixture.mjs';

const novaInPage = (html) => /class="nova"/.test(html) && html.includes(NOVA_SVG.match(/viewBox="[^"]+"/)[0]);
const novaInInfographic = (svg) => /data-part="nova"/.test(svg) && svg.includes(NOVA_SVG.match(/<circle[^>]*>/)?.[0] ?? '<');

test('REQ-624 the Nova logo is on the PDF cover and on every PDF page', () => {
  const pages = agentPdfPages(ARGS);
  assert.ok(pages.length > 3);
  assert.deepEqual(pages.map((p, i) => [i, p.kind, novaInPage(p.svg)]).filter((x) => !x[2]), []);
  assert.equal(pages[0].kind, 'cover');
});

test('REQ-624 the Nova logo is on the use case infographic in both orientations', () => {
  for (const orientation of ['landscape', 'portrait']) {
    const svg = storyPage(ROWS[0], { orientation }).svg;
    assert.ok(/data-part="nova"/.test(svg), `${orientation}: Nova mark`);
    assert.ok(novaInInfographic(svg), `${orientation}: Nova artwork`);
  }
});

test('REQ-624 the judges catch a page without the mark', () => {
  assert.equal(novaInPage('<div class="ftr">go/inspire</div>'), false);
  assert.equal(novaInInfographic('<svg><text>go/inspire</text></svg>'), false);
});
