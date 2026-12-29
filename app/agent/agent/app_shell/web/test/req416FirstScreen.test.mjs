// REQ-416: each App style leads its first screen with its own lead sections, in lead order.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DECIDE, appInfo, openApp, serveDist } from './harness.mjs';

const APP_SHELL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const REGISTRY = JSON.parse(readFileSync(join(APP_SHELL, 'kinds.json'), 'utf8'));
const WHO = { news: 'variance_to_plan', league: 'peer_benchmarking', mail: 'risk_propensity', kanban: 'controls_testing', sheet: 'allocation',
  lab: 'pricing', cockpit: 'forecast', flow: 'journey_path', graph: 'fraud_rings', answer: 'data_agent', map: 'site_territory', agent: 'data_agent' };
const exampleOf = (kindId) => {
  const layout = REGISTRY.kinds.find((k) => k.id === kindId).layout;
  return layout === 'decision_queue' ? 'example_page.json' : `examples/${layout}.json`;
};

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

async function firstScreen(style) {
  const kindId = WHO[style];
  const info = appInfo({ ...DECIDE, theme: 'light' }, 1, { kind: kindId }, exampleOf(kindId));
  const { page, context } = await openApp(browser, served.base, info, { width: 1440, height: 900, hash: `#/${info.pages[0].id}/dashboard` });
  try {
    await page.locator('.page[data-app-style]').waitFor({ timeout: 20000 });
    const shown = await page.evaluate(() => ({
      style: document.querySelector('.page').getAttribute('data-app-style'),
      sections: [...document.querySelectorAll('.page [data-section]')].map((s) => s.getAttribute('data-section')),
    }));
    return { ...shown, holds: info.pages[0].layout?.holds || {} };
  } finally {
    await context.close();
  }
}

test('REQ-416: every App style draws its lead sections first, in its own order', async () => {
  const signatures = new Set();
  let led = 0;
  for (const def of REGISTRY.app_styles) {
    if (def.id === 'agent') continue;
    const got = await firstScreen(def.id);
    const expectedStyle = def.needs?.coordinates ? def.fallback : def.id;
    assert.equal(got.style, expectedStyle, `${def.id} draws data-app-style ${expectedStyle}`);
    const lead = REGISTRY.app_styles.find((d) => d.id === got.style).lead;
    const rank = (s) => {
      const hits = [lead.indexOf(s), lead.indexOf(got.holds[s])].filter((i) => i >= 0);
      return hits.length ? Math.min(...hits) : Infinity;
    };
    const ranks = [...new Set(got.sections)].map(rank);
    const ledCount = ranks.filter((r) => r !== Infinity).length;
    assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b), `${def.id}: lead sections come first, in lead order, in ${JSON.stringify(got.sections)}`);
    if (ledCount) { led += 1; assert.notEqual(ranks[0], Infinity, `${def.id}: the first section is one of its lead sections`); }
    signatures.add(got.sections[0]);
  }
  assert.ok(led >= 8, `at least eight styles draw a lead section first (${led})`);
  assert.ok(signatures.size >= 3, `at least three different first sections (${[...signatures]})`);
});
