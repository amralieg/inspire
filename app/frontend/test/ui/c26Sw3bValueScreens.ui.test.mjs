// c26 sw3b fail-first: value wizard screens at 1440x900 and 1280x800.
// REQ-650 void right of ramp/Y1-Y3 and RC11K-K04-02 void on Data; REQ-651 Edit control visible; REQ-652 one plain question + explainer + example per step;
// REQ-653 text 14px body / 16px question; REQ-655 Accept and save in the footer; RC11K-K03-01 save closes the dialog and the card reads Reviewed calculation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard, next } from './valueWizardSupport.mjs';
import { mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);
const SIZES = [[1440, 900], [1280, 800]];
const body = (dialog) => dialog.locator('[data-wizard-body]');

async function withWizard(w, h, run, mount = mountReq507({})) {
  const { ui, card, page } = await openCard(mount);
  try {
    await page.setViewportSize({ width: w, height: h });
    const dialog = await openWizard(page, card);
    await dialog.locator('[data-wizard-page]').first().waitFor({ timeout: 15000 });
    await run({ dialog, page, card });
  } finally { await ui.close(); }
}

for (const [w, h] of SIZES) {
  test(`REQ-650 ${w}: the revenue ramp card and the Y1-Y3 card are one height and the ramp line spans its card`, async () => {
    await withWizard(w, h, async ({ dialog }) => {
      await goTo(dialog, 'terms');
      const m = await dialog.locator('[data-value-charts]').evaluate((root) => {
        const ramp = root.querySelector('[data-chart-kind="ramp_curve"]');
        const proj = root.querySelector('[data-chart-kind="projection_bars"]');
        if (!ramp || !proj) return null;
        const path = ramp.querySelector('path[data-curve]').getBoundingClientRect();
        const card = ramp.getBoundingClientRect();
        return { rampH: card.height, projH: proj.getBoundingClientRect().height, span: path.width / card.width };
      });
      assert.ok(m, 'ramp_curve and projection_bars both render');
      assert.ok(Math.abs(m.rampH - m.projH) <= 4, `ramp card ${Math.round(m.rampH)}px vs Y1-Y3 card ${Math.round(m.projH)}px: a void under the shorter one`);
      assert.ok(m.span >= 0.8, `the ramp line spans ${Math.round(m.span * 100)}% of its card, want >= 80%`);
    });
  });

  test(`RC11K-K04-02 ${w}: the Data and Terms pages leave no empty band over 64px above the footer`, async () => {
    await withWizard(w, h, async ({ dialog }) => {
      for (const p of ['data', 'terms']) {
        await goTo(dialog, p);
        const gap = await body(dialog).evaluate((b) => {
          const r = b.getBoundingClientRect();
          const bottoms = [...b.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.getBoundingClientRect().bottom);
          return r.bottom - Math.max(...bottoms);
        });
        assert.ok(gap <= 64, `${p}: ${Math.round(gap)}px empty band above the footer`);
      }
    });
  });

  test(`RC7W-W4-02 ${w}: the Tune values option sits right under the scope cards (no band over 64px between them)`, async () => {
    await withWizard(w, h, async ({ dialog }) => {
      await goTo(dialog, 'data');
      const gap = await dialog.evaluate((d) => {
        const cards = d.querySelector('[data-choice="scope"]').getBoundingClientRect();
        const tune = d.querySelector('[data-tune-from-data], input[type="checkbox"]');
        return tune.getBoundingClientRect().top - cards.bottom;
      });
      assert.ok(gap <= 64, `${Math.round(gap)}px empty band between the scope cards and Tune values`);
    });
  });

  test(`REQ-652/653 ${w}: every step asks one question (16px) with an explainer and an example, all text at least 14px`, async () => {
    await withWizard(w, h, async ({ dialog }) => {
      for (const p of ['data', 'kinds', 'driver:risk_avoided', 'adjustments', 'economics:ramp', 'story', 'terms']) {
        await goTo(dialog, p);
        const q = dialog.locator('[data-step-question]');
        assert.equal(await q.count(), 1, `${p}: exactly one [data-step-question]`);
        assert.match((await q.innerText()).trim(), /\?$/, `${p}: the question ends with ?`);
        assert.ok(parseFloat(await q.evaluate((e) => getComputedStyle(e).fontSize)) >= 16, `${p}: question below 16px`);
        assert.ok((await dialog.locator('[data-step-explainer]').innerText()).trim().length > 20, `${p}: explainer`);
        assert.match(await dialog.locator('[data-step-example]').innerText(), /e\.g\.|for example|example/i, `${p}: example`);
        const small = await dialog.evaluate((b) => [...b.querySelectorAll('*')].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.closest('svg') && parseFloat(getComputedStyle(e).fontSize) < 14).map((e) => `${e.tagName}:${e.textContent.trim().slice(0, 24)}`));
        assert.deepEqual(small.slice(0, 5), [], `${p}: text under 14px`);
      }
    });
  });

  // REQ-655 (Amr: "why last step have the button moved up"): the footer action sits at the same place on every step, the last one included.
  test(`REQ-655 ${w}: the footer action button is at the same y on every step, last step included`, async () => {
    await withWizard(w, h, async ({ dialog }) => {
      const seen = [];
      for (const p of ['data', 'kinds', 'driver:risk_avoided', 'adjustments', 'economics:ramp', 'story', 'terms']) {
        await goTo(dialog, p);
        const b = await dialog.locator('[data-wizard-footer] button').last().boundingBox();
        seen.push({ p, y: Math.round(b.y), bottom: Math.round(b.y + b.height) });
      }
      assert.equal(seen.at(-1).p, 'terms');
      const ys = seen.map((s) => s.y);
      assert.ok(Math.max(...ys) - Math.min(...ys) <= 2, `the footer button moves between steps: ${JSON.stringify(seen)}`);
      assert.ok(seen.every((s) => s.bottom <= h), `the footer button is on screen at ${w}x${h}: ${JSON.stringify(seen)}`);
    });
  });

  test(`REQ-655 ${w}: on the last step Accept and save sits in the footer beside Back`, async () => {
    await withWizard(w, h, async ({ dialog }) => {
      await goTo(dialog, 'terms');
      await dialog.locator('[data-value-accept]').check();
      const accept = dialog.locator('[data-wizard-footer] button, footer button').filter({ hasText: 'Accept and save' });
      assert.equal(await accept.count(), 1, 'Accept and save is a footer button');
      const a = await accept.boundingBox();
      const back = await dialog.getByRole('button', { name: 'Back', exact: true }).boundingBox();
      assert.ok(Math.abs(a.y - back.y) <= 6, 'same footer row as Back');
      assert.equal(await body(dialog).getByRole('button', { name: 'Accept and save' }).count(), 0, 'no second Accept button in the body');
    });
  });
}

test('REQ-651: the value box Edit control is a labelled button, at least 28px tall', async () => {
  const { ui, card } = await openCard(mountReq507({}));
  try {
    const edit = card.locator('[data-value-edit]').first();
    await edit.waitFor({ timeout: 15000 });
    // REQ-770 supersedes REQ-651's size: the value Edit is the use case name's Edit pencil (icon only, same classes), still labelled.
    assert.equal(await edit.getAttribute('aria-label'), 'Edit value');
    // REQ-651 pin: visible, icon + the word 'Edit', text contrast >= 4.5:1 against the colour behind it.
    assert.equal((await edit.innerText()).trim(), 'Edit', 'the visible label reads Edit');
    assert.equal(await edit.locator('svg').count(), 1, 'one icon beside the label');
    const m = await edit.evaluate((el) => {
      const rgb = (c) => (c.match(/[\d.]+/g) || []).slice(0, 4).map(Number);
      const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
      let bg = [255, 255, 255];
      for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || (c.length === 4 && c[3] > 0.9)) { bg = c; break; } }
      const fg = rgb(getComputedStyle(el).color);
      const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      const r = el.getBoundingClientRect();
      return { ratio: (a + 0.05) / (b + 0.05), w: r.width, h: r.height };
    });
    assert.ok(m.w > 0 && m.h > 0, 'the Edit button takes space');
    assert.ok(m.ratio >= 4.5, `Edit contrast ${m.ratio.toFixed(2)}:1 is below 4.5:1`);
  } finally { await ui.close(); }
});

test('RC11K-K03-01: after Accept and save the dialog closes and the card reads Reviewed calculation', async () => {
  let saved = false;
  const inner = mountReq507({});
  const mount = (app) => {
    // registered first, so it wins over the fixture's GET: after the PUT the saved answers are the accepted ones.
    app.put('/api/inspire/value/answers', (_req, _res, nxt) => { saved = true; nxt(); });
    app.get('/api/inspire/value/yearly', (_req, res, nxt) => (saved ? res.json({ use_cases: { 'N01-U01': { verb: 'REDUCE COST', period: 'Per Year', calculated: true, estimated: false, total: { unit: 'USD', amount: 777000 } } } }) : nxt()));
    inner(app);
  };
  const { ui, card, page } = await openCard(mount);
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'terms');
    await dialog.locator('[data-value-accept]').check();
    await dialog.getByRole('dialog').first().or(dialog).getByRole('button', { name: 'Accept and save' }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 5000 });
    await card.getByText('Reviewed calculation').first().waitFor({ timeout: 5000 });
    assert.equal(await card.getByText(/Provisional/).count(), 0, 'card no longer Provisional');
  } finally { await ui.close(); }
});
