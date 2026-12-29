import test from 'node:test';
import assert from 'node:assert/strict';
import { infographicSvg } from '../src/lib/docgen/docSvg.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { ROWS } from './c27x_fixture.mjs';

const rows = ROWS.slice(0, 4).map((r, i) => ({ ...r, 'Inspire Score': 8.4 - i * 0.7 }));
const VALUES = Object.fromEntries(rows.map((r, i) => [r.No, { amount: 103200 * (i + 1), currency: 'USD', status: 'estimated', verb: 'CUT COST', story: '', factors: [] }]));
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hueOf = (hex) => {
  const [r, g, b] = rgb(hex);
  if (r > g + 8 && r > b + 8) return 'red';
  if (g > r + 3 && g > b + 3) return 'green';
  if (b > r + 8 && b > g + 3) return 'blue';
  return `neither (${hex})`;
};
const fillOf = (svg, text) => {
  const m = [...svg.matchAll(/<text\b([^>]*)>(?:<tspan[^>]*>)?([^<]*)</g)].find((x) => x[2].trim() === text);
  return m && (m[1].match(/fill="(#[0-9a-fA-F]{6})"/) || [])[1];
};
const model = (withValue) => {
  const m = buildDocModel({ businessName: 'B', useCases: rows, values: withValue ? VALUES : {}, options: { languages: ['English'], blocks: ['inspire_score', 'value'] } });
  m.consultant = { amount: 24000, hours: 96, currency: 'USD' };
  return m;
};

for (const style of ['original', 'editorial_ink', 'bold', 'consulting']) for (const mode of ['light', 'dark']) for (const withValue of [true, false]) {
  test(`REQ-631: the ${style}/${mode} portfolio infographic draws ${withValue ? "the total value red, " : ""}the top score blue and the discovery cost saved green`, () => {
    const m = model(withValue);
    const svg = infographicSvg(m, resolveTheme(style, 'databricks', '', mode));
    const got = [...(style === 'consulting' && withValue ? [] : [['score', '8.4', 'blue']]), ['saved', '$24K', 'green'], ...(withValue ? [['value', '$1M', 'red']] : [])];
    for (const [k, text, hue] of got) {
      const f = fillOf(svg, text);
      assert.ok(f, `${k} tile "${text}" is drawn`);
      assert.equal(hueOf(f), hue, `${k} tile "${text}" fill ${f}`);
    }
  });
}
