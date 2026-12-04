// REQ-770/771: the value Edit button is the name Edit button; it opens Keep / Let me add manually / Recalculate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { mountWizard, openCard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const manualYearly = { verb: 'INCREASE REVENUE', period: 'Per Year', calculated: true, currency: 'USD', total: { unit: 'USD', amount: 250000 }, manual: { by: 'Finance team', reason: 'Q3 board figure' } };
const setup = async (puts = []) => openCard(mountWizard({ puts, putReply: { status: 200, body: { version: 3, yearly: manualYearly, disclaimer: 'x' } } }));

test('REQ-770: the value Edit button has the name Edit button classes and height', async () => {
  const { ui, card } = await setup();
  try {
    const value = card.getByRole('button', { name: 'Edit value' });
    const name = card.getByRole('button', { name: /^Rename / });
    await value.waitFor(); await name.waitFor();
    const read = (b) => b.evaluate((el) => ({ cls: [...el.classList].sort().join(' '), h: Math.round(el.getBoundingClientRect().height) }));
    assert.deepEqual(await read(value), await read(name));
  } finally { await ui.close(); }
});

test('REQ-771: Edit opens the panel; Keep closes it with no save', async () => {
  const puts = [];
  const { ui, card, page } = await setup(puts);
  try {
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.waitFor();
    const text = await panel.innerText();
    assert.match(text, /How did I calculate it/);
    assert.match(text, /\$/, 'the current number is shown');
    for (const n of ['Keep this number', 'Let me add manually', 'Recalculate']) assert.equal(await panel.getByRole('button', { name: n }).count(), 1);
    await panel.getByRole('button', { name: 'Keep this number' }).click();
    await panel.waitFor({ state: 'hidden' });
    assert.equal(puts.length, 0);
  } finally { await ui.close(); }
});

test('REQ-771: Let me add manually saves number, who and reason once; the box shows them', async () => {
  const puts = [];
  const { ui, card, page } = await setup(puts);
  try {
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.getByRole('button', { name: 'Let me add manually' }).click();
    await panel.getByLabel('Number').fill('250000');
    await panel.getByLabel('By whom').fill('Finance team');
    await panel.getByLabel('Reason').fill('Q3 board figure');
    await panel.getByRole('button', { name: 'Save' }).click();
    await panel.waitFor({ state: 'hidden' });
    assert.equal(puts.length, 1);
    assert.deepEqual(puts[0].answers.manual, { amount: 250000, by: 'Finance team', reason: 'Q3 board figure', unit: puts[0].answers.manual.unit, verb: puts[0].answers.manual.verb });
    const box = card.locator('[data-value-box]').first();
    await page.waitForFunction(() => document.querySelector('[data-value-yearly]')?.textContent.includes('250,000'));
    assert.match(await box.innerText(), /Finance team/);
  } finally { await ui.close(); }
});

test('REQ-771: Recalculate opens the existing wizard', async () => {
  const { ui, card, page } = await setup();
  try {
    await card.getByRole('button', { name: 'Edit value' }).click();
    await page.getByRole('dialog', { name: 'Edit value' }).getByRole('button', { name: 'Recalculate' }).click();
    await page.getByRole('dialog', { name: /^Calculating Value at Stake for / }).waitFor();
  } finally { await ui.close(); }
});

test('REQ-781: the manual Currency select defaults to the value unit; choosing EUR saves unit EUR and the box shows it', async () => {
  const puts = [];
  const eur = { ...manualYearly, currency: 'EUR', total: { unit: 'EUR', amount: 250000 } };
  const { ui, card, page } = await openCard(mountWizard({ puts, putReply: { status: 200, body: { version: 3, yearly: eur, disclaimer: 'x' } } }));
  try {
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.getByRole('button', { name: 'Let me add manually' }).click();
    const cur = panel.getByLabel('Currency');
    assert.match(await cur.inputValue(), /^USD\b/, 'defaults to the value unit');
    await cur.fill('euro'); await cur.press('Enter');
    await panel.getByLabel('Number').fill('250000');
    await panel.getByLabel('By whom').fill('Finance team');
    await panel.getByLabel('Reason').fill('Q3 board figure');
    await panel.getByRole('button', { name: 'Save' }).click();
    await panel.waitFor({ state: 'hidden' });
    assert.equal(puts[0].answers.manual.unit, 'EUR');
    await page.waitForFunction(() => document.querySelector('[data-value-yearly]')?.textContent.includes('€250,000'));
  } finally { await ui.close(); }
});

test('REQ-783: searching "euro" in the manual form and pressing Enter saves unit EUR and the box shows €; Escape keeps the old value', async () => {
  const puts = [];
  const eur = { ...manualYearly, currency: 'EUR', total: { unit: 'EUR', amount: 250000 } };
  const { ui, card, page } = await openCard(mountWizard({ puts, putReply: { status: 200, body: { version: 3, yearly: eur, disclaimer: 'x' } } }));
  try {
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.getByRole('button', { name: 'Let me add manually' }).click();
    const cur = panel.getByRole('combobox', { name: 'Currency' });
    assert.equal(await cur.inputValue(), 'USD $ US Dollar');
    await cur.click();
    await cur.fill('euro');
    assert.equal(await panel.getByRole('option').first().innerText(), 'EUR € Euro');
    await cur.press('Escape');
    assert.equal(await panel.getByRole('listbox').count(), 0, 'Escape closes the list');
    await panel.waitFor();
    assert.equal(await cur.inputValue(), 'USD $ US Dollar', 'Escape keeps the old value');
    await cur.fill('dirham');
    assert.deepEqual((await panel.getByRole('option').allInnerTexts()).map((t) => t.slice(0, 3)), ['AED', 'MAD']);
    await cur.fill('euro'); await cur.press('Enter');
    assert.equal(await cur.inputValue(), 'EUR € Euro');
    await cur.focus();
    await cur.press('ArrowDown'); await cur.press('ArrowDown');
    await cur.press('Enter');
    assert.notEqual(await cur.inputValue(), 'EUR € Euro', 'arrow keys move and Enter picks');
    await cur.fill('€'); await cur.press('Enter');
    await panel.getByLabel('Number').fill('250000');
    await panel.getByLabel('By whom').fill('Finance team');
    await panel.getByLabel('Reason').fill('Q3 board figure');
    await panel.getByRole('button', { name: 'Save' }).click();
    await panel.waitFor({ state: 'hidden' });
    assert.equal(puts[0].answers.manual.unit, 'EUR');
    await page.waitForFunction(() => document.querySelector('[data-value-yearly]')?.textContent.includes('€250,000'));
  } finally { await ui.close(); }
});

test('REQ-783: a click on an option picks it, inside the modal', async () => {
  const { ui, card, page } = await setup();
  try {
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.getByRole('button', { name: 'Let me add manually' }).click();
    const cur = panel.getByRole('combobox', { name: 'Currency' });
    await cur.fill('swiss');
    await panel.getByRole('option', { name: /^CHF/ }).click();
    assert.equal(await cur.inputValue(), 'CHF Swiss Franc');
  } finally { await ui.close(); }
});
