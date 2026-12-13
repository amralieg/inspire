// REQ-608 lane 4 (ImplementWizard UI flow findings): fail-first assertions per finding id.
import test from 'node:test';
import assert from 'node:assert/strict';
import { measureRows } from '../../src/lib/measureSettings.js';
import { closeBrowser, goToStep, openFolded, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const ME = { me: { userName: OWNER, displayName: 'Owner' } };

test('implement#1 B3: a delivery option is one card control with a check mark, no checkbox input', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    await goToStep(page, 'What to deliver');
    const cards = page.locator('[data-output]');
    await cards.first().waitFor({ timeout: 15000 });
    assert.ok(await cards.count() >= 1);
    assert.equal(await page.locator('[data-output] input[type="checkbox"]').count(), 0, 'no checkbox inside a delivery card');
    const control = page.locator('[data-output-card]:not([disabled])').first();
    await control.waitFor({ timeout: 10000 });
    const was = await control.getAttribute('aria-checked');
    assert.equal(await control.locator('[data-option-check]').count(), was === 'true' ? 1 : 0, 'a check mark shows exactly when picked');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('implement#2 A1/#3 B5/#16 H3: "What people can do" is its own step of icon cards; blurb on its own line', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    await goToStep(page, 'What to deliver');
    const labels = await page.locator('[data-wizard-header] ol li').allTextContents();
    assert.ok(labels.some((l) => /What people can do/.test(l)), `own step in the bar: ${labels.join(' | ')}`);
    const where = labels.findIndex((l) => /Where it lives/.test(l));
    const feat = labels.findIndex((l) => /What people can do/.test(l));
    assert.ok(feat >= 0 && feat < where, 'the features step comes before Where it lives');
    await goToStep(page, 'What people can do');
    await page.locator('[data-option-card]').first().waitFor({ timeout: 10000 });
    const cards = page.locator('[data-option-card]');
    const n = await cards.count();
    assert.ok(n >= 2 && n <= 3, `icon option cards for edit, decision, alert (per-user access hides some): ${n}`);
    assert.equal(await page.locator('[data-choice="app-options"] input[type="checkbox"]').count(), 0, 'no checkbox rows');
    assert.equal(await cards.evaluateAll((els) => els.filter((e) => e.querySelector('svg')).length), n, 'each card has an icon');
    assert.equal(await page.getByText('What can people do in the App?', { exact: true }).count(), 1, 'one question');
    const lines = await cards.first().evaluate((el) => [...el.querySelectorAll('span.block')].map((s) => s.textContent.trim()));
    assert.ok(lines.length >= 2 && !/\.\s*$/.test(lines[0]), `label and blurb on separate lines: ${JSON.stringify(lines)}`);
    const on = page.locator('[data-option-card][aria-checked="true"]');
    assert.equal(await on.evaluateAll((els) => els.filter((e) => !e.querySelector('[data-option-check]')).length), 0, 'every picked card shows a check mark');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('implement#10 G4: the data-check status sits in the footer row, not absolutely positioned above it', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    await page.route('**/api/inspire/implement/readiness**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      await route.continue();
    });
    await page.getByRole('button', { name: 'Next' }).click();
    const line = page.locator('[data-data-progress]');
    await line.waitFor({ timeout: 10000 });
    assert.notEqual(await line.evaluate((el) => getComputedStyle(el).position), 'absolute');
    await line.waitFor({ state: 'detached', timeout: 30000 });
  } finally { await ui.close(); }
});

test('implement#12 A6: the loading dialog shows the same steps and the same height as the loaded wizard', async () => {
  let release;
  const held = new Promise((done) => { release = done; });
  const ui = await openUi('wizard', ME, '', {
    init: async (page) => { await page.route('**/api/inspire/implement/context?*', async (route) => { await held; await route.continue(); }); },
  });
  const { page } = ui;
  try {
    const dialog = page.locator('[role="dialog"]');
    // REQ-166 (D-AMR-02, Amr 20:30Z; was labels from first paint): while the use case loads the step bar is a loading line with no labels; the dialog height stays the loaded one.
    await page.locator('[data-step-bar-loading]').waitFor({ timeout: 15000 });
    const labels = () => page.locator('[data-wizard-header] ol li').allTextContents();
    // The dialog scales in over dialogEnter (0.98 to 1): wait for it to finish, or the box is measured mid-animation (C65-A6-FLAKE).
    const height = async () => {
      await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished.catch(() => null))));
      return (await dialog.boundingBox()).height;
    };
    const loadingLabels = await labels();
    const loadingHeight = await height();
    release();
    await page.getByText('Loading the use case').waitFor({ state: 'detached', timeout: 15000 });
    await page.locator('[data-step-bar-loading]').waitFor({ state: 'detached', timeout: 15000 });
    // Data groups is the one conditional step: only the table read can drop it (RC6-BLD-01), so it is not compared.
    const plain = (all) => all.map((l) => l.replace(/^\d+\. /, '')).filter((l) => l !== 'Data groups');
    assert.deepEqual(loadingLabels, [], 'the loading step bar lists no step the loaded wizard might then drop');
    assert.ok(plain(await labels()).length > 0, 'the loaded wizard lists its steps');
    const loadedHeight = await height();
    assert.ok(Math.abs(loadingHeight - loadedHeight) <= 2, `loading height ${loadingHeight} vs loaded ${loadedHeight}`);
    assert.deepEqual(ui.pageErrors, []);
  } finally { release(); await ui.close(); }
});

test('implement#14 H1: the step header reads "Step N of M" with no "part" count', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    const part = page.locator('[data-step-part]');
    await part.waitFor({ timeout: 15000 });
    assert.match(await part.innerText(), /^Step \d+ of \d+$/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('implement#15 B5/#16 H3: the App policy is icon option cards, a blocked one is not a card, no stray full stop before a blurb', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    await goToStep(page, 'Where it lives');
    const place = page.getByRole('region', { name: 'App placement' });
    await place.waitFor({ timeout: 15000 });
    await place.getByRole('radio', { name: /^Create a new App/ }).check();
    const group = place.locator('[data-choice="app-policy"]');
    await group.waitFor({ timeout: 15000 });
    assert.equal(await group.locator('input[type="radio"]').count(), 0, 'cards, not radio inputs');
    const cards = group.locator('[data-option-card]');
    const n = await cards.count();
    assert.ok(n >= 1 && n <= 3, `${n} cards`);
    assert.equal(await cards.evaluateAll((els) => els.filter((e) => e.querySelector('svg')).length), n, 'each card has an icon');
    assert.equal(await group.locator('[data-option-card][disabled]').count(), 0, 'a blocked option is not a disabled card');
    assert.doesNotMatch(await group.innerText(), /(^|\n|\s)\.\s/, 'no stray full stop before a blurb');
    const lines = await cards.first().evaluate((el) => [...el.querySelectorAll('span.block')].map((s) => s.textContent.trim()).filter(Boolean));
    assert.ok(lines.length >= 2 && !/\.\s*$/.test(lines[0]), `label and blurb on separate lines: ${JSON.stringify(lines)}`);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

// implement#5 F1 measures the footer row (Back + primary action), present on every step; the
// last step has no Next button (Back + Build), so a Next locator cannot be the measuring stick.
async function heightGaps(page, plant) {
  const dialog = page.locator('[data-implement-overlay] [role=dialog]');
  await dialog.waitFor({ timeout: 15000 });
  const footer = dialog.locator('button', { hasText: /^\s*Back\s*$/ }).locator('xpath=..');
  await footer.waitFor({ timeout: 15000 });
  const box = async () => ({ h: (await dialog.boundingBox()).height, f: (await footer.boundingBox()).y });
  const first = await box();
  const labels = (await page.locator('[data-wizard-header] ol li').allTextContents()).map((l) => l.trim());
  assert.ok(labels.length >= 3, `steps: ${labels.join(' | ')}`);
  const gaps = [];
  let seen = 0;
  for (const [i, label] of labels.slice(1).entries()) {
    await goToStep(page, label.replace(/^\d+\.\s*/, ''));
    seen += 1;
    if (plant && i === labels.length - 2) await dialog.evaluate((el) => { el.style.height = `${el.getBoundingClientRect().height + 40}px`; });
    const now = await box();
    if (Math.abs(now.h - first.h) > 2) gaps.push(`${label}: dialog height ${now.h} vs ${first.h}`);
    if (Math.abs(now.f - first.f) > 2) gaps.push(`${label}: footer top ${now.f} vs ${first.f}`);
  }
  assert.equal(seen, labels.length - 1, `visited ${seen} of ${labels.length - 1} later steps`);
  assert.ok(seen >= 3, `visited ${seen} steps`);
  return { gaps, last: labels[labels.length - 1] };
}

test('implement#5 F1: the Implement dialog keeps one height on every step', async () => {
  const ui = await openUi('wizard', ME);
  try {
    const { gaps } = await heightGaps(ui.page, false);
    assert.deepEqual(gaps, []);
  } finally { await ui.close(); }
});

test('implement#5 F1 must-fail: a planted height change on the last step is caught', async () => {
  const ui = await openUi('wizard', ME);
  try {
    const { gaps, last } = await heightGaps(ui.page, true);
    assert.ok(gaps.some((g) => g.startsWith(`${last}: dialog height`)), `planted change on ${last} not caught: ${gaps.join(' | ')}`);
  } finally { await ui.close(); }
});

test('implement#4 B5: the App look groups are one row of four icon group cards', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    await goToStep(page, 'App look');
    const row = page.locator('[data-choice="app-look-groups"]');
    await row.waitFor({ timeout: 15000 });
    const tabs = row.locator('[role=tab]');
    assert.equal(await tabs.count(), 4);
    assert.equal(await tabs.evaluateAll((els) => els.filter((e) => e.querySelectorAll('svg[data-choice-icon]').length === 1).length), 4, 'one icon per card');
    assert.equal(await tabs.evaluateAll((els) => els.filter((e) => e.querySelector('[data-group-pick]')?.textContent.trim()).length), 4, 'each card names its current pick');
    await row.getByRole('tab', { name: /^Palette/ }).click();
    await page.locator('[data-choice="app-palette"]').waitFor({ state: 'visible', timeout: 10000 });
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('implement#16 H3: replace-edits and experience blurbs sit on their own line', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    for (const [step, choice] of [['What people can do', 'replace-edits'], ['Where it lives', 'app-experience']]) {
      await goToStep(page, step);
      const group = page.locator(`[data-choice="${choice}"]`).first();
      if (choice === 'replace-edits') {
        const modify = page.locator('[data-option-card="modify"]');
        if (await modify.getAttribute('aria-checked') !== 'true') await modify.click();
      }
      if (choice === 'app-experience') await openFolded(page, 'How people start in the App');
      await group.waitFor({ timeout: 10000 });
      const rows = group.locator('label');
      const n = await rows.count();
      assert.ok(n >= 2, `${choice} options`);
      const bad = await rows.evaluateAll((els) => els.map((l) => {
        const blurb = l.querySelector('span.text-text-secondary');
        const name = l.querySelector('span.font-medium');
        return !blurb || getComputedStyle(blurb).display !== 'block' || /:\s*$/.test(name.textContent.trim());
      }).filter(Boolean).length);
      assert.equal(bad, 0, `${choice}: blurb block and no trailing colon`);
    }
  } finally { await ui.close(); }
});

test('value#8 H1: the measure rows say what they mean, in Yes and No', () => {
  const rows = (spec) => Object.fromEntries(measureRows(spec).map((r) => [r.id, r]));
  const on = rows({ holdout: { enabled: true, share: 0.1 }, money: { rule: 'sum', off: false } });
  assert.equal(on.off.label, 'Value stops when the use case is off');
  assert.equal(on.holdout.label, 'Hold back a control group');
  assert.match(on.holdout.summary, /^Yes, /);
  assert.equal(on.off.summary, 'Yes');
  const off = rows({ holdout: { enabled: false }, money: { rule: 'sum', off: true } });
  assert.equal(off.holdout.summary, 'No');
  assert.match(off.off.summary, /^No/);
});
