// REQ-575: Runs (Choose) run card: score + value in the right-hand column, count chips filter the list, search finds runs. Needs at least one run on the App.
import { checks, main } from './rowwalk.mjs';
// The Start list opens with a Demo row (data-run="demo", no score column or chips) and shows only the newest 5 runs until a filter or search is on.
export const RUN_CARD = '[data-run]:not([data-run="demo"])';
export const spec = {
  id: 'REQ-575', title: 'Run card: score+value on the right, count chips filter, search', needs: [],
  route: () => '/#/start',
  async steps(page, a) {
    await page.locator(RUN_CARD).first().waitFor({ timeout: 60000 });
    a.before = await page.locator(RUN_CARD).count();
    // chip filter: press the first chip that has a non-zero count and is not the whole list
    const chip = page.locator(`${RUN_CARD} [data-run-chip="use_cases"]`).first();
    a.chipText = (await chip.innerText().catch(() => '')).replace(/\s+/g, ' ');
    await chip.click().catch(() => {});
    await page.waitForTimeout(800);
    a.pressed = await chip.getAttribute('aria-pressed').catch(() => null);
    a.afterChip = await page.locator(RUN_CARD).count();
    a.banner = await page.locator('[data-run-filter="use_cases"]').count();
    a.unpressed = await page.locator(`${RUN_CARD} [data-run-chip="use_cases"][aria-pressed="false"]`).count();
    const clear = page.getByRole('button', { name: /Clear filter/ }).first();
    if (await clear.count()) await clear.click();
    await page.waitForTimeout(500);
    a.restored = await page.locator(RUN_CARD).count();
    // search by the first run's business name
    a.name = ((await page.locator(RUN_CARD).first().locator('h2,h3,[data-run-name]').first().innerText().catch(() => '')) || '').split('\n')[0].trim();
    const box = page.getByRole('searchbox', { name: 'Search runs and use cases' });
    a.hasSearch = await box.count();
    if (a.hasSearch) {
      await box.fill('zzz no such thing zzz'); await page.waitForTimeout(600);
      a.noneRows = await page.locator(RUN_CARD).count(); a.emptyMsg = await page.locator('[data-runs-empty]').count();
      await box.fill(a.name.slice(0, 6)); await page.waitForTimeout(600);
      a.nameRows = await page.locator(RUN_CARD).count();
      await box.fill('');
    }
  },
  async expect(page, a) {
    const c = checks();
    const card = page.locator(RUN_CARD).first();
    const aside = card.locator('[data-run-aside]');
    if (await c.visible(aside, 'run card has no [data-run-aside] column')) {
      c.ok(await aside.locator('[data-metric="score"]').count() === 1, 'score metric missing in the right column');
      c.ok(await aside.locator('[data-metric="value"]').count() === 1, 'value metric missing in the right column');
      const side = await page.evaluate(() => { const r = document.querySelector('[data-run]:not([data-run="demo"])').getBoundingClientRect(); const s = document.querySelector('[data-run]:not([data-run="demo"]) [data-run-aside]').getBoundingClientRect(); return (s.left + s.right) / 2 - (r.left + r.right) / 2; });
      c.ok(side > 0, `aside is not on the right of the card (offset ${side})`);
    }
    const keys = await card.locator('[data-run-chip]').evaluateAll((es) => es.map((e) => e.getAttribute('data-run-chip')));
    c.ok(keys.length >= 4 && keys.includes('use_cases'), `chips missing: ${keys.join(',')}`);
    c.ok(a.pressed === 'true', `chip "${a.chipText}" not aria-pressed after click (${a.pressed})`);
    // a filter lists every matching run, so it may exceed the 5 shown unfiltered: the proof is the filter banner and every listed card's chip pressed
    c.ok(a.banner === 1 && a.afterChip >= 1 && a.unpressed === 0, `chip filter: banner=${a.banner} rows=${a.afterChip} unpressed=${a.unpressed}`);
    c.ok(a.restored === a.before, `Clear filter did not restore the list ${a.before} -> ${a.restored}`);
    c.ok(a.hasSearch === 1, 'search box "Search runs and use cases" missing');
    if (a.hasSearch) {
      c.ok(a.noneRows === 0 && a.emptyMsg > 0, `no-match search: rows=${a.noneRows} emptyMsg=${a.emptyMsg}`);
      c.ok(a.nameRows >= 1, `search by run name "${a.name}" found ${a.nameRows}`);
    }
    console.log('INFO', JSON.stringify({ runs: a.before, chip: a.chipText, afterChip: a.afterChip, name: a.name, nameRows: a.nameRows }));
    return c.failures;
  },
};
main(spec, import.meta.url);
