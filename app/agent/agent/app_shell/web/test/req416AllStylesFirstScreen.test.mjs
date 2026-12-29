import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DECIDE, appInfo, openApp, serveDist } from './harness.mjs';

const APP_SHELL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const REGISTRY = JSON.parse(readFileSync(join(APP_SHELL, 'kinds.json'), 'utf8'));
const WHO_OLD = { news: 'variance_to_plan', league: 'peer_benchmarking', mail: 'risk_propensity', kanban: 'controls_testing', sheet: 'allocation',
  lab: 'pricing', cockpit: 'forecast', flow: 'journey_path', graph: 'fraud_rings', answer: 'data_agent' };
const exampleOf = (kindId) => {
  const layout = REGISTRY.kinds.find((k) => k.id === kindId).layout;
  return layout === 'decision_queue' ? 'example_page.json' : `examples/${layout}.json`;
};

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

async function look(style) {
  const kindId = WHO[style];
  const info = appInfo({ ...DECIDE, theme: 'light' }, 1, { kind: kindId }, exampleOf(kindId));
  const { page, context } = await openApp(browser, served.base, info, { width: 1440, height: 900, hash: `#/${info.pages[0].id}/dashboard` });
  try {
    await page.locator(`.page[data-app-style="${style}"] header.ph`).waitFor({ timeout: 20000 });
    return await page.evaluate(() => {
      const ph = document.querySelector('header.ph');
      const h1 = ph.querySelector('h1');
      const cs = getComputedStyle(ph);
      const hs = getComputedStyle(h1);
      return {
        head: ph.getAttribute('data-app-head'),
        headBg: cs.backgroundColor, headBorderBottom: `${cs.borderBottomWidth} ${cs.borderBottomStyle}`, headGap: parseFloat(cs.marginBottom),
        h1Family: hs.fontFamily, h1Size: parseFloat(hs.fontSize),
        appBg: getComputedStyle(document.querySelector('.app')).backgroundColor,
        sections: [...document.querySelectorAll('.page [data-section], .page section[id]')].slice(0, 4).map((s) => s.getAttribute('data-section') || s.id),
      };
    });
  } finally {
    await context.close();
  }
}

const WHO = {};
for (const style of REGISTRY.app_styles) WHO[style.id] = REGISTRY.kinds.find((k) => k.app_style === style.id).id;

async function lookAll(style) {
  const kindId = WHO[style];
  const change = { kind: kindId };
  if (style === 'map') change.records = { ...JSON.parse(readFileSync(join(APP_SHELL, exampleOf(kindId)), 'utf8')).records, columns: [{ column: 'latitude', label: 'Latitude', format: 'text' }, { column: 'longitude', label: 'Longitude', format: 'text' }] };
  const info = appInfo({ ...DECIDE, theme: 'light' }, 1, change, exampleOf(kindId));
  const { page, context } = await openApp(browser, served.base, info, { width: 1440, height: 900, hash: `#/${info.pages[0].id}/dashboard` });
  try {
    await page.locator('.page[data-app-style] header.ph').waitFor({ timeout: 20000 });
    return await page.evaluate(() => {
      const ph = document.querySelector('header.ph');
      const cs = getComputedStyle(ph);
      const hs = getComputedStyle(ph.querySelector('h1'));
      const root = document.querySelector('.page');
      const fold = window.innerHeight;
      const onFirstScreen = [...root.querySelectorAll('[data-section], section[id]')].filter((s) => s.getBoundingClientRect().top < fold && s.getBoundingClientRect().height > 0);
      return {
        drawn: root.getAttribute('data-app-style'),
        head: [ph.getAttribute('data-app-head'), cs.backgroundColor, `${cs.borderBottomWidth} ${cs.borderBottomStyle}`, cs.marginBottom, hs.fontFamily, hs.fontSize].join('|'),
        appBg: getComputedStyle(document.querySelector('.app')).backgroundColor,
        first: onFirstScreen.map((s) => s.getAttribute('data-section') || s.id),
      };
    });
  } finally {
    await context.close();
  }
}

test('REQ-416: all 12 registered App styles are drawn, each with its own header, first screen and theme', async () => {
  assert.equal(REGISTRY.app_styles.length, 12, 'twelve registered styles');
  const looks = {};
  for (const style of Object.keys(WHO)) looks[style] = await lookAll(style);
  const missing = Object.entries(looks).filter(([style, l]) => l.drawn !== style).map(([style, l]) => `${style} drew as ${l.drawn}`);
  const triple = (l) => JSON.stringify([l.head, l.first, l.appBg]);
  const byLook = {};
  for (const [style, l] of Object.entries(looks)) (byLook[triple(l)] ||= []).push(style);
  assert.deepEqual(missing, [], 'every registered style is drawn as itself when its data allows it');
  const twins = Object.values(byLook).filter((v) => v.length > 1);
  assert.deepEqual(twins, [], `styles that look identical (header, first screen and theme): ${JSON.stringify(twins)}; not drawn as themselves: ${missing.join(', ')}`);
  assert.ok(new Set(Object.values(looks).map((l) => JSON.stringify(l.first))).size >= 6, 'the first screen differs across styles, not only the header');
});
