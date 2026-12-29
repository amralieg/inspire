import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { closeBrowser } from './uiSupport.mjs';
import { mountWizard, openCard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const yearly = { verb: 'GROW REVENUE', period: 'Per Year', calculated: true, currency: 'USD', total: { unit: 'USD', amount: 450000 }, attribution_pct: 100,
  parts: [{ id: 'revenue_uplift', label: 'Spend recovered from reactivated lapsed customers', amount: 450000,
    inputs: [{ id: 'base', label: 'Revenue this touches per year', kind: 'money', value: 60000000 }, { id: 'up', label: 'Expected uplift (%)', kind: 'pct', value: 0.75 }] }] };

test('REQ-770: Edit opens on the current number and its formula, above Keep this number, Let me add manually and Recalculate, with nothing saved', async () => {
  const puts = [];
  const { ui, card, page } = await openCard(mountWizard({ puts, saved: { version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', answers: { currency: 'USD', drivers: {} }, yearly } }));
  try {
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.waitFor();
    const text = await panel.innerText();
    assert.match(text, /Current number\s*\$450K/, 'the existing number is shown first');
    assert.match(text, /How we got this number/, 'the how-it-was-calculated heading');
    assert.match(text, /Spend recovered from reactivated lapsed customers: .*Revenue this touches per year.* × .*Expected uplift.* = \$450K/, 'the value formula line');
    const at = (label) => text.indexOf(label);
    assert.ok(at('Current number') < at('How we got this number') && at('How we got this number') < at('Keep this number'), 'the number and the formula come before the choices');
    assert.deepEqual(await panel.getByRole('button').evaluateAll((els) => els.map((el) => el.textContent.trim()).filter((t) => ['Keep this number', 'Let me add manually', 'Recalculate'].includes(t))),
      ['Keep this number', 'Let me add manually', 'Recalculate'], 'exactly the three choices, in order');
    assert.equal(puts.length, 0, 'opening Edit saves nothing');
  } finally { await ui.close(); }
});

test('REQ-770: Let me add manually gives a place for the number, who set it and the reason', async () => {
  const { ui, card, page } = await openCard(mountWizard({ puts: [], saved: { version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', answers: { currency: 'USD', drivers: {} }, yearly } }));
  try {
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.waitFor();
    await panel.getByRole('button', { name: 'Let me add manually' }).click();
    for (const [label, type] of [['Number', 'number'], ['By whom', 'text'], ['Reason', 'text']]) {
      assert.equal(await panel.getByLabel(label, { exact: true }).count(), 1, `${label} field`);
      assert.equal(await panel.getByLabel(label, { exact: true }).getAttribute('type'), type, `${label} field type`);
    }
    assert.equal(await panel.locator('input').count(), 3, 'exactly a number, who and a reason can be typed');
    assert.equal(await panel.getByRole('button', { name: 'Save' }).count(), 1, 'a Save button');
  } finally { await ui.close(); }
});

test('REQ-770: the value box Edit control and the use case name Edit control are one component face: same class string, no per-site override', () => {
  const read = (f) => fs.readFileSync(new URL(`../../src/components/${f}`, import.meta.url), 'utf8');
  const box = read('ValueBox.jsx');
  const name = read('UseCaseNameEditor.jsx');
  assert.match(box, /data-value-edit=""[^\n]*className=\{`ms-1 \$\{EDIT_BTN\}`\}/, 'the value box Edit uses EDIT_BTN with only a margin');
  assert.match(name, /className=\{`\$\{overlap \? '-ms-14' : 'ms-1'\} \$\{EDIT_BTN\}`\}/, 'the name Edit uses EDIT_BTN with only a margin');
  assert.match(box, /import \{ EDIT_BTN[^}]*\} from '\.\/UseCaseNameEditor'/, 'the value box takes the face from the name editor');
});
