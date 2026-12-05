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

// GI-4 (REQ-625, REQ-623, REQ-624): the infographic tells the use case story: header, 4-step flow, boxes, go/inspire footer and a link to the use case.
import { chromium } from 'playwright';
import { renderInfographic } from '../src/lib/docgen/designs/infographic.js';
import { infographicPdf } from '../src/lib/generateDocs.js';
import { MEASURE, problems } from './tools/infogCheck.mjs';

const FULL = { ...ROWS[0], KPIs: [{ name: 'Value at stake', direction: 'decrease' }, { name: 'Calls made', direction: 'increase' }, { name: 'Buyers kept', direction: 'increase' }] };
const VAL = { amount: 270000, currency: 'USD', yearly: [{ year: 1, likely: 90000 }, { year: 2, likely: 180000 }, { year: 3, likely: 270000 }] };
const STORY = { appUrl: 'https://app.example.com', sessionId: 's1', business: 'Retail', date: '2026-12-02', value: VAL };
const story = (row, o = {}) => renderInfographic(row, { scenario: 'story', ...STORY, ...o }).svg;
const count = (svg, attr) => (svg.match(new RegExp(`data-${attr}=`, 'g')) || []).length;

test('GI-4 (1): a full use case draws its icon, score, 4 steps, 3 value bars, who, KPIs, tables and go/inspire', () => {
  const svg = story(FULL);
  assert.ok(/data-icon="[a-z]+"/.test(svg.split('data-part="flow"')[0]), 'a domain icon in the header');
  assert.ok(flat(svg).includes('8.3'), 'the score number');
  assert.equal(count(svg, 'step'), 4); assert.equal(count(svg, 'bar'), 3);
  assert.ok(flat(svg).includes('Head of CRM') && flat(svg).includes('CRM Team'), 'sponsor and beneficiary');
  assert.ok(count(svg, 'kpi') >= 2 && count(svg, 'table') === 0, 'REQ-561: no table chips');
  assert.ok(flat(svg).includes('go/inspire') && flat(svg).includes('Open AI01-UC01 in go/inspire'));
});

test('GI-4 (2): the infographic PDF links to the use case URL', async () => {
  const drawn = story(FULL);
  const jpeg = { dataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==', type: 'image/jpeg', width: 2604, height: 1680 };
  const bytes = await infographicPdf({}, THEME, {}, async () => jpeg, drawn);
  assert.ok(Buffer.from(bytes).toString('latin1').includes('/URI (https://app.example.com/#/review/s1/AI01-UC01)'));
});

test('GI-4 (3): a use case with no value, KPIs or sponsor leaves those boxes out', () => {
  const svg = story({ ...FULL, KPIs: [], Sponsor: '' }, { value: null });
  assert.equal(count(svg, 'bar'), 0); assert.equal(count(svg, 'kpi'), 0);
  for (const p of ['value', 'kpis']) assert.ok(!svg.includes(`data-box="${p}"`), p);
  assert.ok(!flat(svg).includes('Sponsor') && !flat(svg).includes('Not calculated yet'));
});

test('GI-4 (4): no overlap or overflow at 1, 3 and 6 KPIs and tables', async () => {
  const browser = await chromium.launch(); const page = await browser.newPage();
  try {
    for (const n of [1, 3, 6]) for (const orientation of ['landscape', 'portrait']) {
      const row = { ...FULL, KPIs: Array.from({ length: n }, (_, i) => ({ name: `Measure number ${i + 1}`, direction: 'increase' })), 'Tables Involved': Array.from({ length: n }, (_, i) => `main.retail.table_${i + 1}`).join(', ') };
      const svg = story(row, { orientation }); const [, w, h] = /width="(\d+)" height="(\d+)"/.exec(svg);
      await page.setViewportSize({ width: Number(w) + 40, height: Number(h) + 40 });
      await page.setContent(`<html><body style="margin:0"><div id="host" style="position:absolute;left:0;top:0">${svg}</div></body></html>`);
      assert.deepEqual(problems(await page.evaluate(MEASURE)), [], `${n} ${orientation}`);
    }
  } finally { await browser.close(); }
});

test('GI-4: drawInfographic draws the story page when it is given the link parts, and a chosen concept still wins', async () => {
  const st = { appUrl: 'https://app.example.com', sessionId: 's1', business: 'Retail', date: '2026-12-02' };
  const svg = await G.drawInfographic(FULL, { options: defaultDocOptions('English'), theme: THEME, post: funnelPick, where: WHERE, used: {}, value: VAL, story: st });
  assert.equal(conceptOf(svg), 'story'); assert.equal(count(svg, 'bar'), 3);
  const funnel = await G.drawInfographic(FULL, { options: { ...defaultDocOptions('English'), infographicStyle: 'funnel' }, theme: THEME, post: funnelPick, where: WHERE, used: {}, story: st });
  assert.notEqual(conceptOf(funnel), 'story');
});

// C39 (C38-C05r3-01, T-DOC-16): the file maker lets the AI pick choose the design (it used to pass the story page, so every file was the same card grid).
import { generateDocs } from '../src/lib/generateDocs.js';
test('C39: generating six infographics with "Let the AI choose" asks the pick route once per use case', async () => {
  const ucs = six.map((r) => ({ ...r, Statement: 'Planners cannot see late deliveries early.', Solution: 'A model flags them.', 'Business Domain': 'Logistics' }));
  const options = { ...defaultDocOptions('English'), layout: 'each', kinds: ['infographic'], businessName: 'Acme' };
  const asked = []; let n = 0;
  const post = async (url, body) => { if (url.includes('infographic-pick')) { asked.push(body.use_case.No); throw Object.assign(new Error('No model'), { status: 503 }); } return {}; };
  const failed = [];
  await generateDocs({ plan: planFiles(options, ucs), options, useCases: ucs, values: {}, businessName: 'Acme', summary: [], foundations: [], folder: '/f', post, sessionId: '1', onFile: (name, st) => { n++; if (st === 'failed') failed.push(name); } });
  assert.equal(asked.length, 6, `pick asked ${asked.length} times`); assert.deepEqual(failed, []);
});

test('C39: Portrait story page fills 85% of the page and a KPI with no name is not drawn', () => {
  const svg = story({ ...FULL, KPIs: [{ name: 'Value at stake' }, { name: '  ' }, { direction: 'increase' }, { name: 'Calls made' }] }, { orientation: 'portrait' });
  const h = Number(/height="(\d+)"/.exec(svg)[1]);
  const bottom = Math.max(...[...svg.matchAll(/data-box="\w+"><rect x="[\d.]+" y="([\d.]+)" width="[\d.]+" height="([\d.]+)"/g)].map((m) => Number(m[1]) + Number(m[2])));
  assert.ok(bottom / h >= 0.85, `content reaches ${Math.round(100 * bottom / h)}%`);
  assert.equal(count(svg, 'kpi'), 2);
});

test('C39: every design drawn under "Let the AI choose" carries the go/inspire link for its use case', async () => {
  const link = { appUrl: 'https://app.example.com', sessionId: 's1' }; const seen = new Set();
  for (const orientation of ['landscape', 'portrait']) {
    const used = {};
    for (const uc of [...six, ...six]) {
      const svg = await G.drawInfographic(uc, { options: { ...defaultDocOptions('English'), orientation }, theme: THEME, post: funnelPick, where: WHERE, used, link });
      seen.add(conceptOf(svg));
      assert.ok(svg.includes(`<a href="https://app.example.com/#/review/s1/${uc.No}" data-link=`), `${conceptOf(svg)}/${orientation}: link to ${uc.No}`);
      assert.ok(flat(svg).includes(`Open ${uc.No} in go/inspire`), `${conceptOf(svg)}/${orientation}: link text`);
    }
  }
  assert.ok(seen.size >= 4, [...seen].join());
});
