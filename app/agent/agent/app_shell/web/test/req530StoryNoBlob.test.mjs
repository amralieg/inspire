import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { SRC, bundleEntry, openBundle } from './harness.mjs';

const META = { key: 'entity_id', label: 'entity_label',
  story: { components: [{ column: 'price_effect', label: 'Price' }, { column: 'volume_effect', label: 'Volume' }], total: 'total_effect' } };
const RECORD = { entity_id: '7', entity_label: 'Item seven', price_effect: 10, volume_effect: 30, total_effect: 40 };
const SENTENCE = 'The figure moved because several inputs shifted together over the period under review. ';
const ENTRY = `
import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import RecordStory from ${JSON.stringify(join(SRC, 'RecordStory.jsx'))};
import { storyOf } from ${JSON.stringify(join(SRC, 'story.js'))};
const { record, meta, view } = window.props;
createRoot(document.getElementById('root')).render(h(RecordStory, { story: storyOf(record, meta, null, null), view, kind: 'driver_breakdown' }));
`;

let browser;
let bundle;
before(async () => { browser = await chromium.launch(); bundle = await bundleEntry(ENTRY); });
after(async () => { await browser?.close(); });

const shown = async (explanation) => {
  const { page, context, errors } = await openBundle(browser, bundle, { record: RECORD, meta: META, view: { explanation, action: 'Check the inputs.' } });
  try {
    await page.locator('[data-story]').waitFor({ state: 'visible' });
    const visible = (await page.locator('[data-story]').innerText()).match(/\S+/g).length;
    const folded = await page.locator('[data-story] details[data-more]').count();
    const full = folded ? await page.locator('[data-story] details[data-more]').evaluate((d) => { d.open = true; return d.closest('[data-story]').innerText; }) : '';
    return { visible, folded, full, errors };
  } finally { await context.close(); }
};

test('must-fail before: a long explanation without the structured words is not shown as one wall of text', async () => {
  const blob = SENTENCE.repeat(12).trim();
  const r = await shown(blob);
  assert.ok(r.visible <= 70, `${r.visible} words visible in the story`);
  assert.equal(r.folded, 1, 'the rest of the explanation is folded');
  assert.equal(r.full.split(SENTENCE.trim()).length - 1, 12, 'opening the fold shows every sentence once');
  assert.deepEqual(r.errors, []);
});

test('must-keep: a short explanation is shown whole with no fold', async () => {
  const r = await shown(SENTENCE.trim());
  assert.equal(r.folded, 0);
  assert.deepEqual(r.errors, []);
});
