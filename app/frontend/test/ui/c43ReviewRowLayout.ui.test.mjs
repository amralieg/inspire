// C43 review lane: REQ-512 (three row actions), REQ-512b/512c (name large and left, buttons beside it, score and value boxes at the right),
// REQ-512e (domain sits in the card, no separate domain or MVP columns), REQ-490 (Use cases and Overview are the only views).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openReview } from './req512Support.mjs';
import { RESULTS_VIEWS, viewOfSearch } from '../../src/lib/resultsView.js';

test.after(closeBrowser);

test('REQ-490: the Review has three views (REQ-1551 Value Map), and the old Business and Assets links land on Overview', () => {
  assert.deepEqual(RESULTS_VIEWS.map((v) => v.id), ['usecases', 'overview', 'valuemap']);
  assert.equal(viewOfSearch('?view=business'), 'overview');
  assert.equal(viewOfSearch('?view=assets'), 'overview');
  assert.equal(viewOfSearch(''), 'usecases');
});

test('REQ-512/512b/512c/512e: each row has Build MVP, Strategy Docs and a value action; name is large at the left, buttons next, score then value boxes at the right; domain is inside the card', async () => {
  const { ui, list } = await openReview();
  try {
    const row = list.locator('[data-use-case-row]').first();
    await row.waitFor();
    const build = row.getByRole('button', { name: /^(Build MVP|Open MVP|Rebuild MVP|Building)/ });
    const docs = row.getByRole('button', { name: /^(Update )?Strategy Docs$/ });
    const valueBox = row.locator('[data-value-box]');
    assert.equal(await build.count(), 1, 'one MVP action');
    assert.equal(await docs.count(), 1, 'one docs action');
    assert.equal(await valueBox.count(), 1, 'one value box or Calculate value action');
    const name = row.locator('[data-row-name]');
    const box = async (l) => l.first().boundingBox();
    const [n, b, d, v] = [await box(name), await box(build), await box(docs), await box(valueBox)];
    const score = await box(row.locator('[data-score-box]'));
    assert.ok(n.x < b.x && b.x < v.x, 'name, then buttons, then value box, left to right');
    assert.ok(Math.abs(b.x - d.x) < 40, 'Build MVP and Strategy Docs share one column');
    assert.ok(score, 'the row has a score box');
    assert.ok(score.x > b.x && score.x < v.x, 'score box sits between the buttons and the value box');
    assert.ok(v.x + v.width > (await row.boundingBox()).x + (await row.boundingBox()).width * 0.7, 'the value box is in the right part of the row');
    const fontSize = await name.first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    assert.ok(fontSize >= 18, `the name is large (${fontSize}px)`);
    const domainInCard = await row.locator('[data-row-domain]').evaluateAll((els) => els.every((el) => el.closest('[data-use-case-row]') && el.parentElement.querySelector('[data-row-name]')));
    assert.equal(domainInCard, true, 'the domain is a line of the name card, not its own column');
    const heads = await list.locator('[data-sort-head]').evaluateAll((els) => els.map((e) => e.dataset.sortHead));
    assert.equal(await list.locator('[data-sort-head="domain"]').evaluateAll((els) => els.every((el) => el.parentElement.querySelector('[data-sort-head="name"]'))), true, 'REQ-610: Domain sorts from inside the Use case header, no Domain column header');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
