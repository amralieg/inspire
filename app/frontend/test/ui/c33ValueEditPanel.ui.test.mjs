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

const eurSaved = { version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', answers: { currency: 'EUR', attribution_pct: 100, drivers: {} },
  yearly: { ...manualYearly, currency: 'EUR', total: { unit: 'EUR', amount: 250000 } } };

test('REQ-781 (REQ-789): the manual form shows the run currency as a label with no picker; an EUR run saves unit EUR and the box shows €, no "$"', async () => {
  const puts = [];
  const eur = { ...manualYearly, currency: 'EUR', total: { unit: 'EUR', amount: 250000 } };
  const { ui, card, page } = await openCard(mountWizard({ puts, saved: eurSaved, putReply: { status: 200, body: { version: 3, yearly: eur, disclaimer: 'x' } } }));
  try {
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.getByRole('button', { name: 'Let me add manually' }).click();
    assert.match(await panel.locator('[data-run-currency]').innerText(), /EUR/, 'the run currency shows as a label');
    assert.equal(await panel.getByRole('combobox').count(), 0, 'no currency picker');
    await panel.getByLabel('Number').fill('250000');
    await panel.getByLabel('By whom').fill('Finance team');
    await panel.getByLabel('Reason').fill('Q3 board figure');
    await panel.getByRole('button', { name: 'Save' }).click();
    await panel.waitFor({ state: 'hidden' });
    assert.equal(puts[0].answers.manual.unit, 'EUR');
    await page.waitForFunction(() => document.querySelector('[data-value-yearly]')?.textContent.includes('€250,000'));
    assert.doesNotMatch(await card.locator('[data-value-yearly]').first().innerText(), /\$/);
  } finally { await ui.close(); }
});

test('REQ-783 (REQ-789): the manual form has no search box or option list; the currency search tests moved to c36CurrencyPick.ui.test.mjs', async () => {
  const { ui, card, page } = await openCard(mountWizard({ saved: eurSaved }));
  try {
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.getByRole('button', { name: 'Let me add manually' }).click();
    assert.equal(await panel.getByRole('combobox').count(), 0);
    assert.equal(await panel.getByRole('listbox').count(), 0);
    assert.match(await panel.locator('[data-run-currency]').innerText(), /EUR € Euro/);
  } finally { await ui.close(); }
});

// C36-UPG-02: a provisional row whose credit share is under 100 showed "Current number $270K" over a line that ended "= $450K".
const shareYearly = { verb: 'GROW REVENUE', period: 'Per Year', estimated: true, calculated: false, currency: 'USD', total: { unit: 'USD', amount: 270000 }, attribution_pct: 60,
  parts: [{ id: 'revenue_uplift', label: 'Spend recovered from reactivated lapsed customers', amount: 450000,
    inputs: [{ id: 'base', label: 'Revenue this touches per year', kind: 'money', value: 60000000 }, { id: 'up', label: 'Expected uplift (%)', kind: 'pct', value: 0.75 }] }] };

test('C36-UPG-02: the Current number equals the product the panel lines show, share factor included', async () => {
  const { ui, card, page } = await openCard(mountWizard({ saved: { version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', answers: { currency: 'USD', attribution_pct: 60, drivers: {} }, yearly: shareYearly } }));
  try {
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.waitFor();
    const text = await panel.innerText();
    assert.match(text, /Current number\s*\$270K/);
    assert.match(text, /\$450K/, 'the part line');
    assert.match(text, /60% Share of this value the use case earns = \$270K/, 'the share factor line ends in the current number');
  } finally { await ui.close(); }
});

// REQ-099: the Save of the manual value shows a spinner and Saving… at once, cannot be pressed twice, and the write is sent once. Fails on origin/dev: there Save stays "Save" and enabled.
test('REQ-099: the manual value Save shows a spinner and Saving… while the write is open and sends one write on a double click', async () => {
  const puts = [];
  const { ui, card, page } = await openCard(mountWizard({ puts, putDelay: 1500, putReply: { status: 200, body: { version: 3, yearly: manualYearly, disclaimer: 'x' } } }));
  try {
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.getByRole('button', { name: 'Let me add manually' }).click();
    await panel.getByLabel('Number').fill('250000');
    await panel.getByLabel('By whom').fill('Finance team');
    await panel.getByLabel('Reason').fill('Q3 board figure');
    const save = panel.locator('button[type="button"]').filter({ hasText: /^Save$/ });
    await save.dblclick();
    const busy = panel.locator('[data-saving]');
    await busy.waitFor({ timeout: 1000 });
    assert.equal((await busy.innerText()).trim(), 'Saving…');
    assert.equal(await busy.locator('svg.animate-spin').count(), 1, 'a spinner');
    assert.equal(await busy.isDisabled(), true, 'cannot be pressed twice');
    await panel.waitFor({ state: 'hidden', timeout: 10000 });
    assert.equal(puts.length, 1, 'one write');
  } finally { await ui.close(); }
});
