// REQ-C47-CUJ-B-BUG-07 (B13 macro chart raw axis numbers) is covered here.
// C47-CUJ-B-BUG-07 (REQ-544): the macro chart's axis labels and aria text are rounded to 1 decimal and sized like body text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openCard, openWizard } from './valueWizardSupport.mjs';
import { FACTOR_PLAN, SERIES, goTo507, mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

const RAW = { ...SERIES, unit: '%', points: SERIES.points.map((p, i) => ({ ...p, value: i === 0 ? -2.51842307487952 : i === 1 ? 8.79301544273407 : Math.min(p.value, 5) })) };

test('C47-B07, C47-CUJ-B-BUG-07: macro chart ticks and aria-label carry at most 1 decimal and a body-size font', async () => {
  const { ui, card, page } = await openCard(mountReq507({ plan: FACTOR_PLAN, series: RAW }));
  try {
    const dialog = await openWizard(page, card);
    await goTo507(dialog, 'macro:offer');
    await dialog.getByRole('button', { name: 'Use public data' }).click();
    await dialog.locator('[data-macro-source="worldbank"]').click();
    await dialog.getByRole('textbox', { name: 'Country' }).fill('USA');
    await dialog.getByRole('textbox', { name: 'Indicator' }).fill('NE.CON.PRVT.KD.ZG');
    await dialog.getByRole('button', { name: 'Get series' }).click();
    await dialog.locator('[data-wizard-page="macro:factor"]').waitFor({ timeout: 15000 });
    const chart = dialog.locator('[data-macro-chart]');
    await chart.waitFor();
    const aria = await chart.getAttribute('aria-label');
    const sizes = await dialog.locator('[data-macro-chart]').evaluate((svg) =>
      [...svg.parentElement.querySelectorAll('text, [data-macro-axis]')].map((e) => ({ t: e.textContent, px: parseFloat(getComputedStyle(e).fontSize) * (e.ownerSVGElement ? svg.getBoundingClientRect().width / 480 : 1) })));
    const texts = [aria, ...sizes.map((s) => s.t)].join(' ');
    assert.ok(sizes.length >= 2, 'tick labels exist');
    assert.doesNotMatch(texts, /\d\.\d{2,}/, `no number has more than 1 decimal: ${texts}`);
    assert.match(aria, /-2\.5% to 8\.8%/);
    for (const s of sizes) assert.ok(s.px <= 14, `tick label ${s.t} renders at ${s.px}px`);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
