// REQ-435: the value box can be edited after a value exists, and the Calculate value wizard offers the five value parts that are not in the data.
// The parts are the wizard's Kinds (one "Include <part>" tick each, REQ-544); the old single-dialog "Value that is not in your data" section no longer exists.
// Usage: --session <run id> --uc <use case title>. Steps: open Calculate value, read the Kinds, tick Time saved and Cost cut, fill their pages, Accept and save; then Edit value, add a number by hand, save.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT, rowOfUc, listedUc } from './walkpick.mjs';
export const PARTS = ['Time saved', 'People productivity', 'Revenue uplift', 'Cost cut', 'Risk avoided'];
// REQ-435 (q435fr6): the App tailors a kind's label to the use case (e.g. "Analyst time saved answering routine order questions"), so a part is found by its name inside the label, not by the whole label.
export const KIND_RE = { 'Time saved': /time saved/i, 'People productivity': /productivity/i, 'Revenue uplift': /revenue uplift/i, 'Cost cut': /cost cut/i, 'Risk avoided': /risk avoided/i };
export const hasPart = (kinds, p) => (kinds || []).some((k) => KIND_RE[p].test(k));
// REQ-435 (hz18r3): the App tailors the whole label (live run 400905358281639 listed "Revenue protected on high-risk orders" for Revenue uplift), so a name match cannot find every part; each Include tick carries its driver id (data-driver-id) and that id is the part.
export const PART_ID = { 'Time saved': 'time_saved', 'People productivity': 'productivity', 'Revenue uplift': 'revenue_uplift', 'Cost cut': 'cost_cut', 'Risk avoided': 'risk_avoided' };
export const hasKind = (s, p) => ((s.kindIds || []).length ? s.kindIds.includes(PART_ID[p]) : hasPart(s.kinds, p));
// A use case that left the shortlist after its value changed (the list is sorted by value) is found again through Show all.
export async function findRow(page, title) {
  let row = rowOfUc(page, title);
  if (!(await row.count())) { const all = page.getByRole('button', { name: /^Show all \d+/ }); if (await all.count()) { await all.first().click(); await page.waitForTimeout(1500); } row = rowOfUc(page, title); }
  return row;
}
// Pure: every wrong thing in the state a walk collected (kinds = the labels of the Include ticks on the Kinds page).
export const problemsOf = (s) => {
  const out = [];
  if (!(s.kinds || []).length) out.push('the Kinds page of the Calculate value wizard lists no kind to include');
  for (const p of PARTS) if (!hasKind(s, p)) out.push(`value part missing from the Kinds page: ${p}`);
  if (!s.editVisible) out.push('no Edit value button on the box after a value exists');
  if (!((s.panelButtons || []).some((t) => /Let me add manually/.test(t)) && (s.panelButtons || []).some((t) => /Recalculate/.test(t)))) out.push(`Edit value panel lacks its choices: ${JSON.stringify(s.panelButtons)}`);
  if (!(/123/.test(s.boxAfterEdit || '') && s.boxAfterEdit !== s.boxAfterCalc)) out.push(`box did not show the hand-typed number: calc=${s.boxAfterCalc} edit=${s.boxAfterEdit}`);
  if (!s.editVisibleAfter) out.push('box is not re-editable after the edit');
  return out;
};
export const spec = {
  id: 'REQ-435', title: 'Value box re-editable; five non-data value parts', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const s = a.state || (a.state = {});
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    const title = await listedUc(page, a.uc);
    let row = rowOfUc(page, title);
    await row.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click({ timeout: 20000 });
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    const recalc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await recalc.count()) await recalc.click();
    await d.locator('ol[aria-label="Steps"]').first().waitFor({ timeout: 60000 });
    const next = async () => {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const n = d.getByRole('button', { name: /^Next$/ }); await n.waitFor({ state: 'visible', timeout: 20000 });
      for (let t = 0; t < 120 && await n.isDisabled(); t++) await page.waitForTimeout(1000);
      const before = await d.innerText(); await n.click();
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
    };
    const kindsPage = d.locator('[data-wizard-page="kinds"]');
    // REQ-435 (q435fr4): Next changes the dialog text at once (Counting...) and the Kinds page renders a moment later, so wait for it before pressing Next again; pressing early skipped Kinds.
    const onKinds = (ms) => kindsPage.waitFor({ timeout: ms }).then(() => true, () => false);
    for (let i = 0; i < 6 && !(await onKinds(i ? 15000 : 1500)); i++) await next();
    for (let i = 0; i < 6 && !(await kindsPage.count()); i++) { const b = d.getByRole('button', { name: /^Back$/ }); if (!(await b.count())) break; await b.click(); await onKinds(3000); }
    await kindsPage.waitFor({ timeout: 30000 });
    s.kinds = (await kindsPage.locator('input[type=checkbox][aria-label^="Include "]').evaluateAll((es) => es.map((e) => e.getAttribute('aria-label').replace(/^Include /, ''))));
    s.kindIds = await kindsPage.locator('input[type=checkbox][data-driver-id]').evaluateAll((es) => es.map((e) => e.getAttribute('data-driver-id')));
    await page.screenshot({ path: `${a.out}/shots/REQ-435_kinds_${page.viewportSize().width}.png` }).catch(() => {});
    for (const p of ['Time saved', 'Cost cut']) { const byId = kindsPage.locator(`input[type=checkbox][data-driver-id="${PART_ID[p]}"]`); const box = (await byId.count() ? byId : kindsPage.getByRole('checkbox', { name: KIND_RE[p] })).first(); if (await box.count() && !(await box.isChecked())) await box.check(); }
    for (let i = 0; i < 14 && !(await d.getByRole('button', { name: /^Accept and save/ }).count()); i++) {
      await next();
      const page_ = d.locator('[data-wizard-page^="driver:"]');
      if (await page_.count()) { const ins = page_.locator('input[type=number]'); for (let k = 0; k < await ins.count(); k++) await ins.nth(k).fill('10').catch(() => {}); }
    }
    // Accept and save stays disabled until the terms box is ticked (StepSave data-value-accept).
    const terms = d.locator('[data-value-accept]').first(); if (await terms.count() && !(await terms.isChecked())) await terms.check();
    await d.getByRole('button', { name: /^Accept and save/ }).first().click();
    await page.waitForTimeout(8000);
    row = await findRow(page, title);
    s.boxAfterCalc = await row.locator('[data-value-amount]').first().innerText().catch(() => '');
    s.editVisible = await row.locator('[data-value-edit]').first().isVisible().catch(() => false);
    await row.locator('[data-value-edit]').first().click({ timeout: 15000 });
    const panel = page.locator('[data-value-edit-panel]'); await panel.waitFor({ timeout: 15000 });
    s.panelButtons = await panel.getByRole('button').allInnerTexts();
    await panel.getByRole('button', { name: 'Let me add manually' }).click();
    await panel.locator('input').first().fill('123456');
    // Save stays disabled until By whom and Reason are filled (ValueEditPanel ok).
    await panel.getByLabel('By whom').fill('walker'); await panel.getByLabel('Reason').fill('live walk of REQ-435');
    await panel.getByRole('button', { name: 'Save' }).click();
    await page.waitForTimeout(6000);
    row = await findRow(page, title);
    s.boxAfterEdit = await row.locator('[data-value-amount]').first().innerText().catch(() => '');
    s.editVisibleAfter = await row.locator('[data-value-edit]').first().isVisible().catch(() => false);
    await page.screenshot({ path: `${a.out}/shots/REQ-435_${page.viewportSize().width}.png` }).catch(() => {});
    console.log(`REQ435 ${JSON.stringify(s)}`);
  },
  async expect(page, a) {
    const c = checks();
    for (const m of problemsOf(a.state || {})) c.ok(false, m);
    return c.failures;
  },
};
main(spec, import.meta.url);
