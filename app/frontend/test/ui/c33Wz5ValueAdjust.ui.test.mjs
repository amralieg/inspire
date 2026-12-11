// REQ-777 / REQ-782 / REQ-UPG-01: the saved "Your adjustments" show in the value Edit panel and in "How we got this number".
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openReader } from './reviewRows.mjs';
import { mountWizard, openCard, PLAN, fakeYearly } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const D0 = PLAN.drivers[0];
const ROWS = [
  { id: 'a1', name: 'New branch network', how: 'pct', dir: 'up', value: 10, to: 'total', why: 'Six branches open in Q2' },
  { id: 'a2', name: 'Lost contract', how: 'amt', dir: 'down', value: 5000, to: D0.id, why: '' },
];
const inputs = Object.fromEntries(D0.asks.map((a) => [a.id, 10]));
const answers = { drivers: { [D0.id]: { on: true, inputs } }, adjustments: ROWS };
const base = fakeYearly({ plan: PLAN, answers }, { calculated: true });
const ADJ_YEARLY = { ...base, before_adjustments: 120000, adjustments: [{ ...ROWS[0], amount: 12000 }, { ...ROWS[1], amount: -5000 }] };

const open = async (yearly, ans = answers) => {
  const errors = [];
  const m = await openCard(mountWizard({ saved: { version: 2, answers: ans, yearly } }));
  m.page.on('pageerror', (e) => errors.push(String(e)));
  await m.card.getByRole('button', { name: 'Edit value' }).click();
  const panel = m.page.getByRole('dialog', { name: 'Edit value' });
  await panel.waitFor();
  return { ...m, panel, errors };
};

test('WZ5-A: the panel lists each adjustment', async () => {
  const { ui, panel } = await open(ADJ_YEARLY);
  try {
    const rows = panel.locator('[data-panel-adjustment]');
    assert.equal(await rows.count(), 2);
    const a1 = await panel.locator('[data-panel-adjustment="a1"]').innerText();
    for (const re of [/Your adjustment/, /New branch network/, /Six branches open in Q2/, /\+10%/, /on the whole value/]) assert.match(a1, re);
    const a2 = await panel.locator('[data-panel-adjustment="a2"]').innerText();
    for (const re of [/Lost contract/, /−\$5/]) assert.match(a2, re);
    assert.ok(a2.includes(`on ${D0.label}`), a2);
  } finally { await ui.close(); }
});

test('WZ5-B: before and after line', async () => {
  const { ui, panel } = await open(ADJ_YEARLY);
  try {
    const t = await panel.locator('[data-panel-before]').innerText();
    assert.match(t, /Before your adjustments/);
    assert.match(t, /120/);
    const total = await panel.locator('[data-panel-amount]').innerText();
    assert.ok(t.includes(total), `${t} should hold ${total}`);
  } finally { await ui.close(); }
});

test('WZ5-C: How we got this number lists adjustments with an answer chip', async () => {
  const { ui, card, page } = await openCard(mountWizard({ saved: { version: 2, answers, yearly: ADJ_YEARLY } }));
  try {
    const reader = await openReader(page, card);
    await reader.getByRole('button', { name: /How we got this number/ }).click();
    assert.equal(await reader.locator('[data-how-adjustment]').count(), 2);
    const a1 = reader.locator('[data-how-adjustment="a1"]');
    assert.match(await a1.locator('[data-chip="answer"]').innerText(), /\+10%/);
    assert.match(await reader.locator('[data-how-adjustment="a2"]').innerText(), /−\$5/);
  } finally { await ui.close(); }
});

test('WZ5-D: old saved values and odd adjustments render without error (REQ-UPG-01)', async () => {
  const old = await open(base);
  try {
    assert.equal(await old.panel.locator('[data-panel-adjustment]').count(), 0);
    assert.equal(await old.panel.locator('[data-panel-before]').count(), 0);
    assert.match(await old.panel.innerText(), new RegExp(D0.label));
    for (const n of ['Keep this number', 'Let me add manually', 'Recalculate']) assert.equal(await old.panel.getByRole('button', { name: n }).count(), 1);
    await old.panel.getByRole('button', { name: 'Keep this number' }).click();
    const reader = await openReader(old.page, old.card);
    await reader.getByRole('button', { name: /How we got this number/ }).click();
    await reader.locator('[data-value-how]').waitFor();
    assert.equal(await reader.locator('[data-how-adjustment]').count(), 0);
    assert.deepEqual(old.errors, []);
  } finally { await old.ui.close(); }
  const odd = { ...ADJ_YEARLY, adjustments: [{ id: 'z', name: 'Gone', how: 'pct', dir: 'up', value: 3, to: 'no_such_part', amount: 1 }] };
  const o = await open(odd);
  try {
    assert.ok((await o.panel.locator('[data-panel-adjustment="z"]').innerText()).includes('on no_such_part'));
    assert.deepEqual(o.errors, []);
  } finally { await o.ui.close(); }
  const man = { verb: 'INCREASE REVENUE', period: 'Per Year', calculated: true, currency: 'USD', total: { unit: 'USD', amount: 250000 }, manual: { by: 'Finance team', reason: 'Q3' }, adjustments: ADJ_YEARLY.adjustments, before_adjustments: 1 };
  const m = await open(man);
  try {
    assert.match(await m.panel.innerText(), /Set by Finance team/);
    assert.equal(await m.panel.locator('[data-panel-adjustment]').count(), 0);
    assert.deepEqual(m.errors, []);
  } finally { await m.ui.close(); }
});

test('WZ5-E: the panel summarises the adjustments you added', async () => {
  const a = await open(ADJ_YEARLY);
  try { assert.match(await a.panel.innerText(), /plus 2 adjustments you added/); } finally { await a.ui.close(); }
  const b = await open(base);
  try { assert.doesNotMatch(await b.panel.innerText(), /adjustments you added/); } finally { await b.ui.close(); }
});

// REQ-777: the value Edit panel shows each existing formula (part label, its inputs, the amount) before the person chooses Keep, Let me add manually or Recalculate.
test('WZ5-F: the panel shows each calculated part as inputs = amount, and the three choices', async () => {
  const { ui, panel } = await open(base);
  try {
    assert.ok(base.parts.length > 0, 'the fixture has parts');
    const text = await panel.innerText();
    for (const p of base.parts) {
      assert.ok(text.includes(`${p.label}:`), `part ${p.label} is listed`);
      assert.ok((p.inputs || []).length > 0, `part ${p.label} has inputs`);
    }
    assert.match(text, / = /, 'each part reads inputs = amount');
    for (const n of ['Keep this number', 'Let me add manually', 'Recalculate']) assert.equal(await panel.getByRole('button', { name: n }).count(), 1, n);
  } finally { await ui.close(); }
});
