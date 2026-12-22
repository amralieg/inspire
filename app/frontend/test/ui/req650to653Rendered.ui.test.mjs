import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, openCard, openWizard } from './valueWizardSupport.mjs';
import { mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

const judgeEdit = (card) => card.locator('[data-value-edit]').first().evaluate((b) => {
  const lum = (c) => { const [r, g, bl] = c.match(/[\d.]+/g).slice(0, 3).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const bg = (e) => { for (let n = e; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba\(.*, 0\)|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
  const a = lum(getComputedStyle(b).color); const z = lum(bg(b));
  const ratio = (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05);
  const problems = [];
  if (!/\bEdit\b/.test(b.textContent)) problems.push('no Edit label');
  if (!b.querySelector('svg')) problems.push('no icon');
  if (!(ratio >= 4.5)) problems.push(`contrast ${ratio.toFixed(2)} below 4.5 (${getComputedStyle(b).color} on ${bg(b)})`);
  return problems;
});

const judgePage = (dialog, page) => dialog.evaluate((d, page) => {
  const problems = [];
  const root = d.querySelector('[data-value-charts]');
  const ramp = root?.querySelector('[data-chart-kind="ramp_curve"]');
  const proj = root?.querySelector('[data-chart-kind="projection_bars"]');
  if (page === 'terms') {
    if (!ramp || !proj) problems.push('ramp and Y1-Y3 cards missing');
    else {
      const rr = ramp.getBoundingClientRect(); const rb = root.getBoundingClientRect();
      const right = Math.max(...[...root.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getBoundingClientRect().right));
      if (right < rb.right - rb.width * 0.15) problems.push('void on the right of the cards');
      if (ramp.querySelector('path[data-curve]').getBoundingClientRect().width / rr.width < 0.8) problems.push('ramp line does not span its card');
    }
  }
  const q = d.querySelectorAll('[data-step-question]');
  if (q.length !== 1) problems.push(`${q.length} questions`);
  else {
    if (!/\?$/.test(q[0].textContent.trim())) problems.push('question has no ?');
    if (parseFloat(getComputedStyle(q[0]).fontSize) < 16) problems.push('question under 16px');
  }
  if (!d.querySelector('[data-step-explainer]')?.textContent.trim()) problems.push('no explainer');
  if (!d.querySelector('[data-step-example]')?.textContent.trim()) problems.push('no example');
  const small = [...d.querySelectorAll('*')].filter((e) => e.offsetParent && !e.closest('svg') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14);
  if (small.length) problems.push('text under 14px: ' + small.slice(0, 4).map((e) => e.tagName + ':' + e.textContent.trim().slice(0, 30) + ':' + getComputedStyle(e).fontSize).join('|'));
  return problems;
}, page);

const PLANTS = {
  'tiny text': (d) => { d.querySelector('[data-step-explainer]').style.fontSize = '10px'; },
  'small question': (d) => { d.querySelector('[data-step-question]').style.fontSize = '12px'; },
  'no example': (d) => { d.querySelector('[data-step-example]').remove(); },
  'no question': (d) => { d.querySelector('[data-step-question]').remove(); },
  'void on the right': (d) => { for (const k of ['ramp_curve', 'projection_bars']) { const e = d.querySelector(`[data-chart-kind="${k}"]`); e.style.width = '30%'; e.style.flex = 'none'; e.style.maxWidth = '30%'; } },
};

async function withWizard(run) {
  const { ui, card, page } = await openCard(mountReq507({}));
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    const dialog = await openWizard(page, card);
    await dialog.locator('[data-wizard-page]').first().waitFor({ timeout: 15000 });
    await run({ dialog, card });
  } finally { await ui.close(); }
}

test('REQ-650 REQ-652 REQ-653 must-keep: every real wizard step passes the rendered judge', async () => {
  await withWizard(async ({ dialog }) => {
    for (const p of ['data', 'kinds', 'driver:risk_avoided', 'adjustments', 'economics:ramp', 'story', 'terms']) {
      await goTo(dialog, p);
      assert.deepEqual(await judgePage(dialog, p), [], p);
    }
  });
});

test('REQ-650 REQ-652 REQ-653 must-fail: planted tiny text, small question, missing example, missing question and a narrowed ramp are each caught', async () => {
  for (const [name, plant] of Object.entries(PLANTS)) {
    await withWizard(async ({ dialog }) => {
      const p = name === 'void on the right' ? 'terms' : 'kinds';
      await goTo(dialog, p);
      assert.deepEqual(await judgePage(dialog, p), [], `${name}: clean before the plant`);
      await dialog.evaluate(`(${plant.toString()})(document)`);
      assert.ok((await judgePage(dialog, p)).length > 0, `${name} not caught`);
    });
  }
});

test('REQ-651 must-keep and must-fail: the value box Edit control passes the judge; an icon-only or faint copy is caught', async () => {
  const { ui, card } = await openCard(mountReq507({}));
  try {
    await card.locator('[data-value-edit]').first().waitFor({ timeout: 15000 });
    assert.deepEqual(await judgeEdit(card), []);
    await card.locator('[data-value-edit]').first().evaluate((b) => { [...b.childNodes].forEach((n) => { if (n.nodeType === 3) n.textContent = ''; }); b.className = ''; b.setAttribute('style', 'color: rgb(200, 200, 200); background-color: rgb(255, 255, 255)'); });
    const problems = await judgeEdit(card);
    assert.ok(problems.some((p) => /no Edit label/.test(p)) && problems.some((p) => /contrast/.test(p)), `caught: ${problems.join('; ')}`);
  } finally { await ui.close(); }
});
