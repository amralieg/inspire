import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { BRAND_NAME } from '../src/lib/brand.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { ARGS } from './c27x_fixture.mjs';

const PNG = new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64'));

test('REQ-624: every PPTX slide uses the branded layout that carries the go/inspire name and the Nova image', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const slides = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
  assert.ok(slides.length > 10);
  for (const n of slides) {
    const rels = await zip.file(n.replace('slides/', 'slides/_rels/') + '.rels').async('string');
    const layout = rels.match(/slideLayouts\/(slideLayout\d+\.xml)/)?.[1];
    assert.ok(layout, `${n} has a layout`);
    const xml = await zip.file(`ppt/slideLayouts/${layout}`).async('string');
    const layoutRels = await zip.file(`ppt/slideLayouts/_rels/${layout}.rels`).async('string');
    assert.ok(xml.includes(BRAND_NAME) && /<p:pic>/.test(xml), `${n} layout names go/inspire and draws the Nova image`);
    assert.match(layoutRels, /media\/[^"]+\.(png|svg)/, `${n} layout links the image`);
  }
});

test('REQ-624: the Excel Summary opens with the go/inspire name in B1 and an image anchored on that sheet', async () => {
  const model = buildDocModel({ businessName: 'Acme', useCases: [{ id: 'AI1-UC1', name: 'Predict churn', domain: 'Sales', score: 8 }], values: {}, options: { languages: ['English'] } });
  const zip = await JSZip.loadAsync(Buffer.from(await (await buildXlsx({ ...model, nova: { bytes: PNG } }, ['name'])).arrayBuffer()));
  const wb = await zip.file('xl/workbook.xml').async('string');
  assert.match(wb, /<sheet sheetId="1" name="Summary"/);
  const sheet = await zip.file('xl/worksheets/sheet1.xml').async('string');
  const shared = [...(await zip.file('xl/sharedStrings.xml').async('string')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
  const b1 = sheet.match(/<c r="B1"[^>]*t="s"[^>]*><v>(\d+)<\/v>/);
  assert.ok(b1 && shared[Number(b1[1])] === BRAND_NAME, 'B1 is go/inspire');
  assert.match(sheet, /<drawing r:id=/);
  const sheetRels = await zip.file('xl/worksheets/_rels/sheet1.xml.rels').async('string');
  const drawing = sheetRels.match(/drawings\/(drawing\d+\.xml)/)[1];
  const drawingRels = await zip.file(`xl/drawings/_rels/${drawing}.rels`).async('string');
  assert.match(drawingRels, /media\/image\d*\.png/);
  const core = await zip.file('docProps/core.xml').async('string');
  const app = await zip.file('docProps/app.xml').async('string');
  assert.ok(core.includes(BRAND_NAME) && app.includes(`<Company>${BRAND_NAME}</Company>`));
});
