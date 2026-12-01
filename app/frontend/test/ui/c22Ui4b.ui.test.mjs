// c22 lane 4b (ImplementWizard UI flow findings): fail-first assertions per finding id.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openFolded, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const ME = { me: { userName: OWNER, displayName: 'Owner' } };

const lookTab = async (page, name) => {
  await goToStep(page, 'Where it lives');
  await openFolded(page, 'App look');
  const look = page.getByRole('region', { name: 'App look' });
  await look.getByRole('tab', { name, exact: true }).click();
  return look;
};
const iconCards = (group) => group.locator('[data-option-card]');
const allHaveIcons = async (cards) => cards.evaluateAll((els) => els.length > 0 && els.every((e) => e.querySelector('svg')));

test('implement#7 B5: Light / Dark is two icon option cards, not a segmented switch', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    const look = await lookTab(page, 'Palette');
    const group = look.locator('[data-choice="app-theme"]');
    await group.waitFor({ timeout: 15000 });
    const cards = iconCards(group);
    assert.deepEqual(await cards.evaluateAll((els) => els.map((e) => e.dataset.optionCard)), ['light', 'dark']);
    assert.ok(await allHaveIcons(cards), 'each card has an icon');
    assert.equal(await group.locator('button[aria-pressed]').count(), 0, 'no segmented buttons');
    await cards.nth(1).click();
    assert.equal(await cards.nth(1).getAttribute('aria-checked'), 'true');
    assert.equal(await cards.nth(1).locator('[data-option-check]').count(), 1, 'a check mark on the pick');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('implement#8 B5/E1: five palette cards with icons and a search for the rest, on one left edge', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    const look = await lookTab(page, 'Palette');
    const group = look.locator('[data-choice="app-palette"]');
    await group.locator('[data-swatch]').first().waitFor({ timeout: 15000 });
    const cards = iconCards(group);
    assert.equal(await cards.count(), 5, 'the 5 most used palettes');
    assert.ok(await allHaveIcons(cards), 'each palette card has an icon');
    const search = group.getByRole('searchbox', { name: /search/i });
    await search.fill('mono');
    await group.locator('[data-swatch="mono"]').waitFor({ timeout: 5000 });
    await search.fill('');
    assert.equal(await cards.count(), 5, 'clearing the search goes back to five');
    const lefts = await cards.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
    const rows = await cards.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    for (const top of new Set(rows)) {
      const first = lefts[rows.indexOf(top)];
      assert.ok(Math.abs(first - lefts[0]) <= 1, `row at ${top} starts at ${first}, first row at ${lefts[0]}`);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('implement#11 B5: Keep it fresh is three icon option cards with Recommended on Daily', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    await goToStep(page, 'First run');
    const group = page.locator('[data-choice="freshness"]');
    if (!(await group.count())) await openFolded(page, 'Keep it fresh');
    await group.waitFor({ timeout: 15000 });
    const cards = iconCards(group);
    assert.deepEqual(await cards.evaluateAll((els) => els.map((e) => e.dataset.optionCard)), ['off', 'daily', 'weekly']);
    assert.ok(await allHaveIcons(cards), 'each card has an icon');
    assert.equal(await group.locator('button[aria-pressed]').count(), 0, 'no segmented buttons');
    assert.equal(await cards.locator('[data-recommended]').count(), 1, 'one Recommended');
    assert.equal(await group.locator('[data-option-card="daily"] [data-recommended]').count(), 1, 'it sits on the Daily card');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('implement#13 B5: each layout card carries one icon, all the same size', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    const look = await lookTab(page, 'Layout');
    const cards = look.locator('[data-choice="app-layout"] label');
    await cards.first().waitFor({ timeout: 15000 });
    const icons = await cards.evaluateAll((els) => els.map((e) => { const i = e.querySelector('svg[data-layout-icon]'); const b = i?.getBoundingClientRect(); return b ? [Math.round(b.width), Math.round(b.height)] : null; }));
    assert.equal(icons.length, 3);
    assert.ok(icons.every((s) => s && s[0] > 0), `an icon per card: ${JSON.stringify(icons)}`);
    assert.equal(new Set(icons.map(String)).size, 1, `same size: ${JSON.stringify(icons)}`);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
