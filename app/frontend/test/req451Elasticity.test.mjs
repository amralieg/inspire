import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { elasticityText } from '../src/lib/macroData.js';
import { closeBrowser } from './ui/uiSupport.mjs';
import { goTo, openCard, openWizard } from './ui/valueWizardSupport.mjs';
import { mountReq507 } from './ui/req507Support.mjs';

test('REQ-451: the elasticity number names its unit', () => {
  assert.equal(elasticityText(1.25), '1.3x the change in the indicator');
  assert.equal(elasticityText(0), '0x the change in the indicator');
  const src = readFileSync(new URL('../src/components/value/StepMacro.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('{elasticityText(elasticity)}'));
});

test.after(closeBrowser);

test('REQ-451-status: every number in the value dialog is shown with its unit and is reasonable', async () => {
  const BAD = /NaN|undefined|null|Infinity|\[object/;
  const { ui, card, page } = await openCard(mountReq507({}));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'story:draft');
    await dialog.locator('[data-story-big]').filter({ hasText: /a year$/ }).waitFor({ timeout: 15000 });
    const big = await dialog.locator('[data-story-big]').innerText();
    assert.match(big, /^\S*\d[\d,.]*\S*( [A-Z]{3})? a year$/, `the yearly number is shown: ${big}`);
    assert.ok(Number(big.replace(/[^\d.]/g, '')) > 0, 'the yearly number is above zero');
    for (const id of ['payback', 'profit', 'trust']) {
      const tile = (await dialog.locator(`[data-story-tile="${id}"]`).innerText()).trim();
      assert.ok(tile.split('\n').map((x) => x.trim()).filter(Boolean)[1], `the ${id} tile shows its value`);
      assert.doesNotMatch(tile, BAD);
    }
    const lines = await dialog.locator('[data-story-line]').allInnerTexts();
    assert.equal(lines.length, 5, 'the story has its five lines');
    for (const l of lines) assert.doesNotMatch(l, BAD, `a story line shows no broken number: ${l}`);
    assert.ok(lines.filter((l) => /\d/.test(l)).length >= 2, `the story lines carry their numbers: ${lines.join(' | ')}`);
    await dialog.locator('[data-story-numbers] > summary').click();
    const rows = dialog.locator('[data-story-numbers] [data-param]');
    const shown = await rows.count();
    assert.equal(shown, Number((await dialog.locator('[data-story-numbers] > summary').innerText()).match(/\((\d+)\)/)[1]), 'every number behind the story has a row');
    assert.ok(shown >= 8, `the drivers' numbers, the ramp and the costs are all listed: ${shown}`);
    const facts = await rows.evaluateAll((els) => els.map((e) => {
      const input = e.querySelector('input[type=number]:not([aria-label^="Owner"])');
      const data = e.querySelector('[data-from-data]');
      return { id: e.getAttribute('data-param'), unit: e.querySelector('[data-param-unit]')?.textContent.trim() || '', value: data ? data.textContent.trim() : input ? input.value : '', fromData: Boolean(data), kind: e.getAttribute('data-param') };
    }));
    for (const f of facts) {
      assert.ok(f.value !== '' && f.value !== '...', `${f.id} shows its number`);
      assert.doesNotMatch(f.value, BAD, `${f.id} is a real number`);
      const n = Number(f.value.replace(/[^\d.]/g, ''));
      assert.ok(Number.isFinite(n) && n >= 0, `${f.id} is a finite number: ${f.value}`);
      if (!f.fromData) assert.ok(f.unit, `${f.id} names its unit`);
      if (f.unit === '%') assert.ok(n <= 100, `${f.id} is a share of 100: ${f.value}`);
      if (/^(hours|people)$/.test(f.unit)) assert.ok(n < 1e6, `${f.id} is not absurd: ${f.value}`);
    }
    assert.doesNotMatch(await dialog.innerText(), BAD, 'the story page shows no broken number');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
