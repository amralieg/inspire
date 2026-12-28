// REQ-512b (Amr 24 Nov, A2) as later amended by REQ-512c ("put the boxes to the right") and REQ-512e (Build MVP and Strategy Docs take the place of the
// removed columns): in the real Review page the name has a pencil right after it on the same line, the score and value boxes and the row actions sit
// to the right of the name, and the run box at the top shows the run name with the total value of the use cases.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openReview } from './req512Support.mjs';

test.after(closeBrowser);

const box = async (loc, what) => { assert.ok(await loc.count() > 0, `missing ${what}`); return loc.first().boundingBox(); };

test('REQ-512b: pencil beside the name, score box, value box and both actions to the right of it, total value in the run box', async () => {
  const r = await openReview();
  try {
    const row = r.row('N01-U01');
    const name = await box(row.locator('[data-row-name]'), 'name');
    const pencil = await box(row.locator('[aria-label*="Rename" i], [aria-label*="Edit" i]'), 'pencil');
    assert.ok(pencil.x >= name.x + name.width - 1 && Math.abs(pencil.y - name.y) < name.height, 'the pencil follows the name on its line');
    const score = await box(row.locator('[data-score-box]'), 'score box');
    const value = await box(row.locator('[data-value-box], [data-value-yearly]'), 'value box');
    const docs = await box(row.getByRole('button', { name: /Strategy Docs/ }), 'Strategy Docs');
    const build = await box(row.getByRole('button', { name: /(Build|Open|Rebuild) MVP|Building/ }), 'MVP action');
    for (const [what, b] of Object.entries({ score, value, docs, build })) assert.ok(b.x >= name.x + name.width, `${what} sits to the right of the name`);
    const total = await box(r.page.locator('[data-run-box] [data-run-total-value]'), 'run total value');
    const run = await box(r.page.locator('[data-run-box]'), 'run box');
    assert.ok(total.x >= run.x && total.y >= run.y && total.y + total.height <= run.y + run.height, 'the total value is inside the run box');
    assert.match(await r.page.locator('[data-run-box] [data-run-total-value]').first().innerText(), /6[.,]7/);
    assert.deepEqual(r.ui.pageErrors, []);
  } finally { await r.ui.close(); }
});
