// RC3-W4b-05 (RC5 L10b): six use cases with "AI choose" get at least 4 concepts (none more than twice), the use case's value is drawn,
// and Portrait plans the same files as Landscape and draws a portrait page.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/lib/generateDocs.js';
import { planFiles, defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { ROWS, flat } from './c27x_fixture.mjs';

const THEME = resolveTheme('original', 'databricks', '', 'light');
const WHERE = { inspire_database: 'db', warehouse_id: 'w', session_id: '1' };
const six = Array.from({ length: 6 }, (_, i) => ({ ...ROWS[0], No: `AI1-UC0${i + 1}`, Name: `Rank accounts ${i + 1}`, 'Analytics Technique': 'Classification and ranking' }));
const funnelPick = async () => ({ pick: { scenario: 'funnel', title: 'Rank the sites', steps: ['Collect data', 'Score each site', 'Act on the top ones'] } });
const run = async (orientation, extra = {}) => {
  const used = {}; const out = [];
  for (const uc of six) out.push(await G.drawInfographic(uc, { options: { ...defaultDocOptions('English'), orientation }, theme: THEME, post: funnelPick, where: WHERE, used, ...extra }));
  return out;
};
const conceptOf = (svg) => /data-infog="(\w+)"/.exec(svg)[1];

test('W4b-05: six use cases with AI choose get 4+ concepts, none more than twice', async () => {
  const ids = (await run('landscape')).map(conceptOf);
  const count = ids.reduce((m, x) => ({ ...m, [x]: (m[x] || 0) + 1 }), {});
  assert.ok(Object.keys(count).length >= 4, JSON.stringify(count));
  assert.ok(Math.max(...Object.values(count)) <= 2, JSON.stringify(count));
});

test('W4b-05: a use case with a value draws its value figure', async () => {
  const [svg] = await run('landscape', { value: { amount: 270000, currency: 'USD' } });
  assert.ok(flat(svg).includes('$270K'), 'the value figure is in the SVG');
});

test('W4b-05: Portrait plans the same files as Landscape and draws a portrait page', async () => {
  const o = { ...defaultDocOptions('English'), kinds: ['infographic'], layout: 'each', languages: ['English'] };
  const l = planFiles({ ...o, orientation: 'landscape' }, six); const p = planFiles({ ...o, orientation: 'portrait' }, six);
  assert.equal(p.length, l.length); assert.ok(p.length === 6 && p.every((f) => f.orientation === 'portrait'));
  const svg = (await run('portrait'))[0];
  const [, w, h] = /<svg [^>]*width="(\d+)" height="(\d+)"/.exec(svg);
  assert.ok(Number(h) > Number(w));
});
