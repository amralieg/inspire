import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { DECIDE, HISTORY, ROWS, CURRENT, appInfo, openApp, serveDist, tracked } from './harness.mjs';

// REQ-533: the record drawer opens on the story: the charts before the prose, at most 40 words before the first chart, no number twice, "How sure is this?" folded, queue progress k of n.
const EXAMPLE = JSON.parse(readFileSync(new URL('../../example_page.json', import.meta.url), 'utf8'));
const STORY = { components: [{ column: 'price_effect', label: 'Price' }, { column: 'volume_effect', label: 'Volume' }, { column: 'mix_effect', label: 'Mix' }], total: 'total_effect' };
const effects = (i) => ({ price_effect: 100 + i, volume_effect: 1932 + i, mix_effect: 7 + i, total_effect: 2039 + 3 * i });
const rows = ROWS.map((r, i) => ({ ...r, ...effects(i), ai_evidence: JSON.stringify(['Rows checked: 12', 'q-value: 0.02']), confidence_level: 'high', ai_confidence_reason: 'Checked against the last run.', ai_what: 'Units sold rose while price and mix held steady across the quarter. '.repeat(6) }));
const versions = [{ ...CURRENT, total_effect: 900 }, { ...CURRENT, total_effect: 1400 }, { ...CURRENT, total_effect: 2039 }];
const COMPARED = { x: 2039, mean: 410, sd: 380, band: [-350, 1170], rank: 3, n: 40, direction: 'higher', flagged: true, status: 'above normal',
  points: [{ name: 'This record', x: 2039 }, { name: 'Average', x: 410 }] };
const STATUSES = { statuses: { New: 3, 'In progress': 1, Done: 2 } };

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

test('the drawer story draws the bridge, the strip against the list and the trend before any prose, holds 40 words before the first chart, shows no number twice, folds the evidence and counts the queue', async () => {
  const info = appInfo({ ...DECIDE }, 1, { result_table: 'main.pricing.loss_desk_out', records: { ...EXAMPLE.records, story: STORY } });
  const { routes } = tracked({
    records: ({ route, json }) => json(200, { rows, total: rows.length, offset: 0, limit: route.request().postDataJSON().limit || 25, actions: true, changes: false, summary: null, errors: {}, status_counts: STATUSES }),
    'records/history': ({ json }) => json(200, { ...HISTORY, versions }),
    'records/population': ({ json }) => json(200, { count: 40, text: 'Higher than most of the 40 records.', compared: COMPARED }),
  });
  const { page, context } = await openApp(browser, served.base, info, { routes });
  try {
    await page.evaluate(() => { location.hash = `#/${location.hash.split('/')[1]}/work`; });
    await page.locator('.card--table tbody tr .cell-t').first().waitFor({ timeout: 20000 });
    await page.locator('.cell-t').first().click();
    const story = page.locator('dialog[open] [data-story]');
    await story.waitFor({ timeout: 15000 });
    const labels = await story.locator('svg[role="img"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    assert.match(labels[0], /^How the change adds up, Price, Volume, Mix/, 'the bridge is the first chart');
    assert.ok(labels.some((l) => /This record against the normal range and the average/.test(l)), 'the record is drawn against the others');
    assert.ok(labels.some((l) => /over the versions of this record/.test(l)), 'the trend is drawn');
    const before = await story.evaluate((root) => {
      const range = document.createRange();
      range.setStart(root, 0);
      range.setEndBefore(root.querySelector('svg[role="img"]'));
      return range.toString().trim().split(/\s+/).filter(Boolean).length;
    });
    assert.ok(before <= 40, `${before} words before the first chart`);
    const numbers = (await story.innerText()).match(/\d[\d,]*(?:\.\d+)?/g) || [];
    assert.deepEqual(numbers.filter((n, i) => numbers.indexOf(n) !== i), [], 'no number is shown twice');
    const evidence = story.locator('details[data-evidence]');
    assert.equal(await evidence.evaluate((d) => d.open), false, 'evidence starts collapsed');
    assert.equal(await page.getByText('q-value: 0.02').isVisible(), false, 'the evidence text is hidden until opened');
    assert.match(await evidence.locator('summary').innerText(), /How sure is this\?/);
    assert.match(await story.locator('[data-queue]').innerText(), /^2 of 6 done$/);
  } finally { await context.close(); }
});
