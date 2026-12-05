// C34 (RC7W-W5-07, REQ-525/526): the design and theme picked in the Documents wizard reach every file kind, through generateDocs (the entry the wizard calls).
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultDocOptions, planFiles } from '../src/lib/docgen/docOptions.js';
import { generateDocs } from '../src/lib/generateDocs.js';

const JPEG = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABsSFBcUERsXFhceHBsgKEIrKCUlKFE6PTBCYFVlZF9VXVtqeJmBanGQc1tdhbWGkJ6jq62rZ4C8ybqmx5moq6T/2wBDARweHigjKE4rK06kbl1upKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKT/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/aAAwDAQACEQMRAD8A';
const uc = (id, name) => ({ No: id, Name: name, usecase: name, 'Business Domain': 'Logistics', Subdomain: 'Delivery', type: 'Opportunity', Statement: 'Planners cannot see late deliveries early.',
  Solution: 'A model flags late deliveries.', 'go/inspire Score': 8.7, Quality: 'Very High', 'Quality Score': 4.3, best_of_best: 'N' });
const UCS = [uc('P01-U01', 'Predict late deliveries'), uc('P01-U02', 'Cover a quiet depot')];

// A browser stand-in just big enough for svgToPng (see c28Vibe.test.mjs): every SVG drawn is recorded.
function fakeBrowser() {
  const drawn = []; let live = false;
  globalThis.Image = class { set src(v) { live = true; drawn.push(decodeURIComponent(String(v).split(',').slice(1).join(','))); queueMicrotask(() => this.onload && this.onload()); } };
  const doc = { createElement: () => { live = false; return ({ getContext: () => ({ fillRect() {}, drawImage() {} }), toDataURL: () => `data:image/jpeg;base64,${JPEG}` }); } };
  Object.defineProperty(globalThis, 'document', { configurable: true, get: () => (live ? doc : undefined) });
  return drawn;
}
async function make(style, theme) {
  const drawn = fakeBrowser(); const saved = {};
  const post = async (url, body) => { if (url.endsWith('/docs/save')) saved[body.name] = Buffer.from(body.content_base64, 'base64'); return {}; };
  const options = { ...defaultDocOptions('English'), layout: 'each', kinds: ['pptx', 'pdf', 'infographic'], businessName: 'Acme', style, theme };
  await generateDocs({ plan: planFiles(options, UCS), options, useCases: UCS, values: {}, businessName: 'Acme', summary: [], foundations: [], folder: '/f', post, sessionId: '1', onFile: () => {} });
  return { saved, drawn: drawn.join('\n') };
}
const PICKS = [['editorial_ink', 'light'], ['bold', 'light'], ['consulting', 'light'], ['original', 'dark'], ['editorial_ink', 'dark']];

test('every pick of design and theme changes the PowerPoint and the pages drawn for the PDFs', async () => {
  const base = await make('original', 'light');
  assert.equal(Object.keys(base.saved).length, 6, 'a deck, a PDF and an infographic PDF per use case are saved');
  for (const [style, theme] of PICKS) {
    const other = await make(style, theme);
    for (const [name, bytes] of Object.entries(base.saved)) if (name.endsWith('.pptx')) assert.ok(Buffer.compare(bytes, other.saved[name]) !== 0, `${name}: ${style}/${theme} differs from original/light`);
    assert.notEqual(other.drawn, base.drawn, `the PDF pages for ${style}/${theme} differ from original/light`);
  }
});

test('the drawn PDF pages carry the picked theme colours: Dark paints a dark page, another design its own page colour', async () => {
  const bg = (svg) => (svg.match(/\.ap \{ position: relative[^}]*?background: (#[0-9a-f]{6})/i) || [])[1];
  const light = bg((await make('original', 'light')).drawn); const dark = bg((await make('original', 'dark')).drawn); const ink = bg((await make('editorial_ink', 'light')).drawn);
  assert.ok(light && dark && ink, 'the page colour is found');
  assert.equal(new Set([light, dark, ink]).size, 3, `three different page colours, got ${light} ${dark} ${ink}`);
});

// RC7W-W5-08: the infographic wrote NaN into the PDF stream. Root cause: svgOps.pathOps read an arc's flags ("a2 2 0 012-2") as one number, so every icon with such an arc lost
// its last numbers. A missing number is never drawn.
import { ICONS, icon } from '../src/lib/docgen/designs/infog/icons.js';
import { svgToOps } from '../src/lib/docgen/svgOps.js';
import { infographicFor } from '../src/lib/docgen/infographicApi.js';

test('W5-08: no infog icon turns into NaN in the PDF operators (arc flags written without a space)', () => {
  const bad = Object.keys(ICONS).filter((name) => JSON.stringify(svgToOps(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">${icon(name, 4, 4, 24, '#ffffff')}</svg>`).ops).includes('NaN'));
  assert.deepEqual(bad, []);
});

test('W5-08: the infographic of a use case with no score, value or metrics has no NaN in its PDF operators', () => {
  const sparse = { No: 'AI01-UC22', Name: 'Recommend Next Product Per Customer', Statement: 'Customers buy a subset of products.', Solution: 'Recommend the next product.', 'Business Domain': 'Sales' };
  const svg = infographicFor(sparse, { orientation: 'portrait', scenario: 'story', theme: null });
  assert.ok(!svg.includes('NaN'), 'no NaN in the SVG');
  assert.ok(!JSON.stringify(svgToOps(svg).ops).includes('NaN'), 'no NaN in the PDF operators');
});
