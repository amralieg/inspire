// REQ-806 (W57): with an Arabic run language the App shell sets dir=rtl and mirrors its layout.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist } from './harness.mjs';
import { mirrorOption, shellDirection } from '../src/direction.js';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const STEP = (anchor) => ({ anchor, title: anchor, text: anchor });
const STEPS = ['decision', 'kpis', 'records'].map(STEP);
const tourOf = (languages) => ({ tour: { languages, steps: Object.fromEntries(languages.map((l) => [l, STEPS])) } });
const LANGUAGES = [{ code: 'en', dir: 'ltr', steps: STEPS }, { code: 'ar', dir: 'rtl', steps: STEPS }];

test('the shell direction follows the language the viewer gets: Arabic is rtl, English and no tour are ltr', () => {
  assert.deepEqual(shellDirection({ languages: LANGUAGES }, ['ar-EG']), { dir: 'rtl', lang: 'ar' });
  assert.deepEqual(shellDirection({ languages: LANGUAGES }, ['en-US']), { dir: 'ltr', lang: 'en' });
  assert.deepEqual(shellDirection(null, ['ar']), { dir: 'ltr', lang: 'en' });
});

test('a chart option mirrors in rtl (legend, grid, x axis, y axis, donut) and stays untouched in ltr', () => {
  const option = { legend: { top: 0, right: 0 }, grid: { left: 58, right: 16 }, xAxis: { type: 'category' }, yAxis: [{ type: 'value' }, { type: 'value', position: 'right' }],
    title: { left: '34%' }, series: [{ type: 'pie', center: ['35%', '52%'] }] };
  assert.equal(mirrorOption(option, 'ltr'), option);
  const m = mirrorOption(option, 'rtl');
  assert.deepEqual([m.legend.left, m.legend.right], [0, undefined]);
  assert.deepEqual([m.grid.left, m.grid.right], [16, 58]);
  assert.equal(m.xAxis.inverse, true);
  assert.deepEqual(m.yAxis.map((a) => a.position), ['right', 'left']);
  assert.equal(m.title.left, '66%');
  assert.equal(m.series[0].center[0], '65%');
  assert.equal(option.grid.left, 58, 'the given option is not changed');
});

const sides = () => {
  const box = (sel) => document.querySelector(sel)?.getBoundingClientRect();
  const side = box('.top .mark');
  return { dir: document.documentElement.dir, lang: document.documentElement.lang, sideCentre: side ? side.left + side.width / 2 : null, width: innerWidth,
    sideways: document.documentElement.scrollWidth - innerWidth };
};

test('an Arabic App opens right to left with the header mirrored, an English one stays left to right', async () => {
  const ar = await openApp(browser, served.base, appInfo({}, 1, tourOf(['Arabic'])), { locale: 'ar' });
  try {
    const got = await ar.page.evaluate(sides);
    assert.equal(got.dir, 'rtl');
    assert.equal(got.lang, 'ar');
    assert.ok(got.sideCentre > got.width / 2, `the brand and navigation start on the right (centre ${got.sideCentre} of ${got.width})`);
    assert.ok(got.sideways <= 0, 'no sideways scroll in rtl');
  } finally { await ar.context.close(); }
  const en = await openApp(browser, served.base, appInfo({}, 1, tourOf(['English', 'Arabic'])), { locale: 'en-US' });
  try {
    const got = await en.page.evaluate(sides);
    assert.equal(got.dir, 'ltr');
    assert.ok(got.sideCentre < got.width / 2, 'the brand and navigation start on the left');
  } finally { await en.context.close(); }
});
