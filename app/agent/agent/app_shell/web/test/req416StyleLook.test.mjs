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

test('REQ-416: each App style draws a different header and theme in the browser, not one shared frame', async () => {
  const looks = {};
  for (const style of Object.keys(WHO)) looks[style] = await look(style);
  const headSig = (l) => JSON.stringify([l.head, l.headBg, l.headBorderBottom, l.headGap, l.h1Family, l.h1Size]);
  assert.ok(new Set(Object.values(looks).map(headSig)).size >= 4, 'at least four different computed headers');
  assert.ok(new Set(Object.values(looks).map((l) => l.appBg)).size >= 6, 'at least six different theme backgrounds');
  assert.match(looks.news.h1Family, /Georgia/, 'the paper style sets its masthead in a serif');
  assert.notEqual(looks.news.headBorderBottom, '0px none', 'the paper masthead has a rule under it');
  for (const dark of ['cockpit', 'graph']) {
    assert.notEqual(looks[dark].headBg, 'rgba(0, 0, 0, 0)', `${dark} header is a filled band`);
    assert.notEqual(looks[dark].headBg, looks.mail.headBg, `${dark} header differs from the plain client style`);
    assert.notEqual(looks[dark].appBg, looks.mail.appBg, `${dark} theme differs from the light client style`);
  }
  assert.ok(looks.league.h1Size < looks.mail.h1Size, 'the dense style draws a smaller header title');
  assert.ok(looks.league.headGap < looks.mail.headGap, 'the dense style draws a tighter header');
});
