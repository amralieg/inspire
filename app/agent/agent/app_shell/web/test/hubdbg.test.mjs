import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, ASK_GROUPS, askAudit, chartsDrawn, idle, myWorkOf, openApp, pickCase, serveDist, TABLE, until } from './harness.mjs';
// REQ-506: no side rail; a section opens by its hash.
const goRail = (page, id) => page.evaluate((s) => { location.hash = `#/${location.hash.split('/')[1]}/${s}`; }, id);
import { wholeMoney } from '../src/format.js';
// REQ-506: no side rail; a section opens by its hash.
const goSection = (page, section) => page.evaluate((s) => { location.hash = `#/${location.hash.split('/')[1]}/${s}`; }, section);
// REQ-506: the Ask Genie button is the Genie side of the Screen | Genie switch, and Genie fills the page.
const genieAgain = async (page) => { // REQ-506: Genie is a mode; opening another use case brings the screen back
  if (!(await page.locator('[data-genie-full]').count())) await openGenieMode(page);
};
const openGenieMode = async (page) => {
  await page.locator('[data-mode-switch] [data-mode="genie"]').click();
  await page.locator('[data-genie-full]').waitFor({ state: 'visible' });
};
import {
  DEFAULT_VIEW, dueText, isMine, moneyText, nothingText, ownerName, pickReason, reasonFilters,
  sortThings, totals, useCaseState, viewRows, viewWords,
} from '../src/hub.js';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const ME = ['pat.lee', 'example.com'].join('@');
const SAM = ['sam.ortiz', 'example.com'].join('@');
const TODAY = '2026-10-24';
const WEEKS = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2026, 7, 3 + 7 * i)).toISOString().slice(0, 10));
const RUNS = { updated: '2026-10-20T06:00:00Z', as_of: '2026-10-20', cadence_days: 7, next: '2026-10-27', stale: false, count: 6, failed: false };
const item = (key, label, tier, money, extra = {}) => ({ key, label, tier, money, why: null, owner: null, status: null, reason: null, due: null, ...extra });
const DESK = [
  item('a', 'Blue denim jacket, store 12', 'Act now', 8400, { owner: ME, status: 'In progress', reason: 'Discount too deep', due: TODAY,
    why: 'It has been 40% off for 6 weeks and is not selling more, so each week loses about $1,400 of margin.' }),
  item('b', 'Wool coat, store 4', 'Act now', 7200, { reason: 'Price below cost', why: 'It has sold below cost since 1 October, after a second markdown.' }),
  item('d', 'Leather boots, store 2', 'Act now', 6000, { owner: ME, reason: 'Stock in the wrong store', due: '2026-10-30' }),
  item('h', 'Linen trousers, store 12', 'Review', 1800, { reason: 'Discount too deep' }),
  item('m', 'Rain boots, store 9', 'Monitor', 50, { owner: SAM, due: '2026-10-20', reason: 'Discount too deep' }),
];
const INVOICES = [
  item('c', 'Supplier 3381, invoice 77188', 'Act now', 6950, { owner: ME, due: '2026-10-22', reason: 'Same amount and date' }),
  item('f', 'Supplier 1150, invoice 66102', 'Act now', 5300, { reason: 'Same amount, new number' }),
];
const done = (fixed, fixedQ, dismissedQ, saved, savedN, savedQ, savedQN) => ({
  fixed, fixed_q: fixedQ, dismissed: dismissedQ + 1, dismissed_q: dismissedQ, saved_n: savedN, saved, saved_q_n: savedQN, saved_q: savedQ,
  first_fixed: '2026-09-01T10:00:00Z', first_saved: '2026-09-08T06:00:00Z',
});
const entry = (items, extra = {}) => ({
  visible: true, tracked: true, money: true, categories: ['ai_cat_driver'], served: 'delta', items, total: items.length, truncated: false,
  done: done(12, 5, 1, 9750, 9, 4100, 4), weeks: WEEKS.map((week, i) => ({ week, saved: i > 8 ? 1000 * (i - 8) : 0 })), runs: RUNS, ...extra,
});
const HUB = {
  today: TODAY, quarter: '2026-10-01', since: WEEKS[0], errors: {},
  pages: {
    n01_u05: entry(DESK),
    n02_u01: entry(INVOICES, { done: done(9, 3, 1, 11500, 7, 3000, 2) }),
    n02_u02: entry([], { done: done(15, 2, 0, 20050, 15, 0, 0), runs: { ...RUNS, updated: '2026-10-10T06:00:00Z', as_of: '2026-10-10', next: '2026-10-17', stale: true } }),
    n02_u03: entry([], { done: done(0, 0, 0, 0, 0, 0, 0) }),
    n02_u04: { visible: false, tracked: false, note: '' },
  },
};
const CATEGORIES = { ai_cat_driver: { meaning: 'why the item is on the list', values: ['Discount too deep', 'Price below cost', 'Stock in the wrong store'] } };
const run = (extra) => ({ summary: null, nothing_to_act: null, decision_basis: 'measured', currency: 'USD', as_of_date: '2026-10-20', ...extra });
const SUMMARIES = {
  n01_u05: { run: run({ summary: 'Deep discounts on winter wear are losing margin without selling more.' }), categories: CATEGORIES, note: '' },
  n02_u01: { run: run({}), categories: {}, note: '' },
  n02_u02: { run: run({}), categories: {}, note: '' },
  n02_u03: { run: run({ decision_basis: 'predicted', nothing_to_act: 'The forecast is still learning and is not accurate enough to act on.' }), categories: {}, note: '' },
};
const INFO = () => appInfo({ business: 'Contoso Retail' }, 5, TABLE);

function hubRoutes(hub = HUB, summaries = SUMMARIES) {
  return {
    overview: ({ route, json, seen }) => {
      const body = route.request().postDataJSON();
      (seen.hub ||= []).push(body);
      if (!body.page) return json(200, hub);
      const picked = body.ai?.ai_cat_driver || [];
      const one = hub.pages[body.page];
      const items = picked.length ? one.items.filter((i) => picked.includes(i.reason)) : one.items;
      return json(200, { ...hub, pages: { [body.page]: { ...one, items, total: items.length } } });
    },
    summary: ({ json, url }) => json(200, summaries[url.searchParams.get('page')] || { run: null, categories: {}, note: 'none' }),
    'records/history': ({ json, url, seen }) => {
      const key = url.searchParams.get('record_key') || url.searchParams.get('key');
      (seen.history ||= []).push(Object.fromEntries(url.searchParams));
      const found = Object.values(hub.pages).flatMap((e) => e.items || []).find((i) => i.key === key);
      const listed = /^R(\d+)$/.exec(key || '');
      const current = { entity_id: key, entity_label: found?.label || (listed ? `Item number ${Number(listed[1])} with a long descriptive name` : `Item ${key}`), priority_tier: found?.tier || 'Act now', record_key: key,
        valid_from: '2026-10-20T06:00:00.000Z', valid_to: null, is_current: true, change_source: 'run', changed_by: 'run 7', valid_from_us: '101' };
      return json(200, { record_key: key, fields: HISTORY_FIELDS, versions: [current], current, deleted: false, truncated: false });
    },
    my_work: ({ route, json, seen }) => {
      const body = route.request().postDataJSON();
      (seen.work ||= []).push(body);
      const items = OVERDUE[body.page] || [];
      return json(200, myWorkOf(body.page, { overdue: { n: items.length, items } }));
    },
    impact: ({ json, url, seen }) => {
      (seen.impact ||= []).push(url.searchParams.get('page'));
      return json(200, IMPACT);
    },
  };
}

const OVERDUE = {
  n01_u05: [{ key: 'a', label: 'Blue denim jacket, store 12', due: '2026-10-20' }, { key: 'd', label: 'Leather boots, store 2', due: '2026-10-21' },
    { key: 'b', label: 'Wool coat, store 4', due: '2026-10-22' }],
  n02_u01: [{ key: 'c', label: 'Supplier 3381, invoice 77188', due: '2026-10-22' }],
};
const closedRecord = (key, label, measured, reported) => ({ key, label, status: 'Done', state: 'left', reason: null, note: null, at_close: measured || reported, now: 0,
  measured, reported, closed: '2026-10-21T06:00:00Z' });
const IMPACT = {
  visible: true, tracked: true, money: true, holds: false, since: '2026-10-01', served: 'delta', current: { records: 20, held: 0 },
  estimated: { 'Act now': { n: 2, money: 15600 }, Review: { n: 1, money: 1800 } }, reported: { n: 1, n_since: 1, money: 2400, money_since: 2400 },
  measured: { n: 2, n_since: 2, money: 13550, money_since: 13550 },
  closed: { Done: { n: 3, n_since: 3 }, Dismissed: { n: 0, n_since: 0 }, 'Could not fix': { n: 0, n_since: 0 } },
  outcomes: { left: 3, missing: 0, resolved: 0, flagged: 0, unchecked: 0 }, reasons: [], holdout: null,
  records: [closedRecord('g1', 'Rain jacket with a long descriptive name, store 7', 8400, null), closedRecord('g2', 'Supplier 2207, invoice 51120', 5150, null),
    closedRecord('g3', 'Canvas tote, store 3', null, 2400)],
};

const field = (name, kind, role = 'business', type = 'STRING') => ({ name, kind, role, type, editable: false });
const HISTORY_FIELDS = [field('entity_id', 'text', 'id'), field('entity_label', 'text'), field('priority_tier', 'text'), field('record_key', 'text', 'history'),
  field('valid_from', 'timestamp', 'history', 'TIMESTAMP'), field('valid_to', 'timestamp', 'history', 'TIMESTAMP'),
  field('is_current', 'boolean', 'history', 'BOOLEAN'), field('change_source', 'text', 'history'), field('changed_by', 'text', 'history')];

const open = (info, options = {}) => openApp(browser, served.base, info, { width: 1440, routes: hubRoutes(options.hub, options.summaries), ...options });
const tileTexts = (page) => page.locator('.kpi').evaluateAll((tiles) => tiles.map((t) => [t.querySelector('.kpi-l').innerText, t.querySelector('.kpi-v').innerText,
  t.querySelector('.kpi-s').innerText]));
const hashOf = (page) => page.evaluate(() => window.location.hash);

for (let i = 0; i < 8; i++) test(`dbg ${i}`, async () => {
  const { page, seen, context } = await openApp(browser, served.base, INFO(), { width: 1440, routes: hubRoutes() });
  const logs = [];
  page.on('console', (m) => logs.push(m.text()));
  page.on('pageerror', (e) => logs.push('ERR ' + e.message));
  await page.goto(`${served.base}#/n01_u05?rec=R002`);
  await page.waitForFunction(() => /^#\/n01_u05\/work\?.*rec=R002/.test(location.hash));
  try {
    await page.waitForFunction(() => document.querySelector('dialog.drawer[open] h2')?.textContent === 'Price-loss decision desk for Item number 2 with a long descriptive name', null, { timeout: 8000 });
  } catch (e) {
    const dump = await page.evaluate(() => ({ hash: location.hash, dlg: [...document.querySelectorAll('dialog')].map((d) => d.className + ' open=' + d.open + ' ' + d.innerText.slice(0, 200)), rows: document.querySelectorAll('[data-work] tbody tr').length, body: document.body.innerText.slice(0, 400) }));
    console.log('DBGFAIL', JSON.stringify(dump), JSON.stringify(logs.slice(-5)), JSON.stringify(seen.history));
    throw e;
  }
  await context.close();
});
