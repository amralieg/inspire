// c35 (REQ-785, REQ-787, REQ-788): the Classify step keeps sorting in successive calls past 30 rounds, shows the pace and "Stop and let me choose",
// and the Start step asks the business name first, focused.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const table = (i, sorted) => ({ level: 'table', name: `t${i}`, fqn: `main.s.t${i}`, in: true, tables: 1, ...(sorted ? { reason: 'Business table (x)' } : { reason: 'Sorting…', pending: true }) });
// n tables, all pending in the first answer; each follow-up sorts the first table it is asked about and leaves the others pending.
const classify = (n, delay, seen) => (app) => app.post('/api/inspire/scope/classify', async (req, res) => {
  seen.push(req.body);
  const picks = req.body.picks;
  if (picks) await sleep(seen.length === 2 ? delay + 1000 : delay);
  const ids = picks ? picks.map((f) => Number(f.split('.t')[1])) : Array.from({ length: n }, (_, i) => i);
  const kids = ids.map((i, k) => table(i, picks ? k === 0 : n > 100 && i === 1)); // C36-W1b-04: Next needs two tables in, so with >100 the first answer holds one sorted table beside the one the first round sorts
  res.json({ partial: true, partial_note: 'x', catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: ids.length,
    children: [{ level: 'schema', name: 's', fqn: 'main.s', kind: 'business', in: true, reason: 'Business schema', tables: ids.length, children: kids }] }] });
});
const draftOf = async (page) => JSON.parse(await page.locator('output[aria-label="Wizard draft"]').innerText());
const ready = (page) => page.locator('output[aria-label="Step ready"]').innerText();
const PACE = /Sorting \d+ items? left · about \d+ more minutes? at the current pace/;
async function open(n, delay, seen) {
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: classify(n, delay, seen) });
  return { ui, step: ui.page.locator('[data-wiz-step="tree"]') };
}

test('REQ-787: sorting goes past 30 rounds while each call makes progress, then unlocks Next with nothing labelled time budget', async () => {
  const seen = [];
  const { ui, step } = await open(36, 0, seen);
  try {
    await until(async () => (await ready(ui.page)) === 'yes', 'sorting ends', 30000);
    assert.equal(seen.length, 37, 'one first call and 36 follow-ups, no cap at 30');
    assert.ok(!/time budget/i.test(await step.innerText()));
    assert.match(await step.locator('[data-tree-totals]').innerText(), /^36 in, 0 out/);
  } finally { await ui.close(); }
});

test('REQ-785: the pace shows "estimating…" then minutes; Stop and let me choose stops the calls, keeps the split and unlocks Next (10 tables: not sorted, kept)', async () => {
  const seen = [];
  const { ui, step } = await open(10, 300, seen);
  try {
    const status = step.locator('[data-tree-resting]');
    await status.waitFor({ timeout: 15000 });
    assert.match(await status.innerText(), /Sorting \d+ items? left · estimating…/);
    assert.equal(await ready(ui.page), 'no');
    await until(async () => PACE.test(await status.innerText().catch(() => '')), 'the pace in minutes', 15000);
    await step.getByRole('button', { name: 'Stop and let me choose' }).click();
    const calls = seen.length;
    await sleep(1500);
    assert.equal(seen.length, calls, 'no call after Stop');
    assert.equal(await ready(ui.page), 'yes', 'Next unlocks');
    assert.equal(await step.locator('[data-tree-resting]').count(), 0);
    const totals = await step.locator('[data-tree-totals]').innerText();
    assert.match(totals, /^10 in, 0 out/);
    const draft = await draftOf(ui.page);
    assert.equal(draft.tree.length, 0, 'the draft keeps the stopped split');
    assert.ok(!JSON.stringify(draft.treeResult).includes('"pending":true'), 'the draft holds nothing pending');
    assert.ok(JSON.stringify(draft.treeResult).includes('not sorted, kept'));
  } finally { await ui.close(); }
});

test('REQ-785 REQ-786: Stop with more than 100 tables leaves the not sorted ones Excluded, "not sorted, left out"', async () => {
  const seen = [];
  const { ui, step } = await open(101, 300, seen);
  try {
    const status = step.locator('[data-tree-resting]');
    await until(async () => PACE.test(await status.innerText().catch(() => '')), 'the pace in minutes', 20000);
    await step.getByRole('button', { name: 'Stop and let me choose' }).click();
    assert.equal(await ready(ui.page), 'yes');
    const m = /^(\d+) in, (\d+) out/.exec(await step.locator('[data-tree-totals]').innerText());
    assert.ok(m && Number(m[1]) + Number(m[2]) === 101 && Number(m[2]) > 90, `most are out: ${m && m[0]}`);
    assert.equal((await step.locator('[data-tree-list="out"] [data-tree-reason]').first().innerText()).trim(), 'not sorted, left out');
    assert.ok((await draftOf(ui.page)).tree.length > 90, 'the draft lists them as exclusions');
  } finally { await ui.close(); }
});

test('REQ-788: step 1 shows the Business name above the profile choice and focuses it; the path cards are on step 2', async () => {
  const ui = await openUi('choose', { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] }, '&demo=1', {});
  try {
    await ui.page.locator('[data-start-new]').first().click();
    const name = ui.page.getByRole('textbox', { name: 'Business Name' });
    await name.waitFor({ timeout: 15000 });
    const top = async (loc) => (await loc.boundingBox()).y;
    assert.ok(await top(name) < await top(ui.page.locator('[data-launch-profile]')), 'the name is above the profile choice');
    assert.equal(await ui.page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Business Name');
    assert.equal(await ui.page.locator('[data-wiz-path]').count(), 0, 'REQ-792: the path cards moved to step 2');
    await name.fill('Example Co');
    await ui.page.getByRole('button', { name: 'Next' }).click();
    await ui.page.locator('[data-wiz-path="discover"]').waitFor();
  } finally { await ui.close(); }
});

// c36 (REQ-785, REQ-793): the first answer of a whole UC is partial with catalogs whose read was late (pending, no children).
const cat = (i, sorted) => ({ level: 'catalog', name: `c${i}`, fqn: `c${i}`, env: 'prod', kind: 'business', in: true, tables: 30, ...(sorted ? { reason: 'Production business catalog', children: [{ level: 'schema', name: 's', fqn: `c${i}.s`, kind: 'business', in: true, reason: 'Business schema', tables: 2, children: [0, 1].map((t) => ({ level: 'table', name: `t${t}`, fqn: `c${i}.s.t${t}`, in: true, tables: 1, reason: 'Business table (x)' })) }] } : { reason: 'Sorting…', pending: true, children: [] }) });
// each follow-up sorts `step` of the catalogs it is asked about (0: no progress at all)
const lateCats = (n, step, delay, seen) => (app) => app.post('/api/inspire/scope/classify', async (req, res) => {
  seen.push(req.body);
  const picks = req.body.picks;
  if (picks) await sleep(delay);
  const ids = picks ? picks.map((f) => Number(f.slice(1))) : Array.from({ length: n }, (_, i) => i);
  res.json({ partial: true, partial_note: `0 schemas and 0 tables are still being sorted. ${ids.length} catalog reads are still to do.`, catalogs: ids.map((i, k) => cat(i, Boolean(picks) && k < step)).concat(picks ? [] : [cat(n, true)]) }); // C36-W1b-04: one sorted catalog with two tables is in from the first answer
});
const openLate = async (n, step, delay, seen) => {
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: lateCats(n, step, delay, seen) });
  return { ui, step: ui.page.locator('[data-wiz-step="tree"]') };
};

test('REQ-785 REQ-793: late catalog reads show "Sorting N items left" and Stop from the first render; Stop leaves the pending catalogs "not sorted, left out"', async () => {
  const seen = [];
  const { ui, step } = await openLate(8, 1, 400, seen);
  try {
    const status = step.locator('[data-tree-resting]');
    await status.waitFor({ timeout: 15000 });
    assert.match(await status.innerText(), /Sorting 8 items left/);
    assert.equal(await step.locator('[data-tree-partial]').count(), 0, 'no stale "still to do" note beside it');
    await step.getByRole('button', { name: 'Stop and let me choose' }).click();
    assert.equal(await ready(ui.page), 'yes');
    assert.ok(JSON.stringify((await draftOf(ui.page)).treeResult).includes('not sorted, left out'));
    assert.ok(!JSON.stringify((await draftOf(ui.page)).treeResult).includes('"pending":true'));
  } finally { await ui.close(); }
});

test('REQ-793: a follow-up that sorts nothing never leaves a partial answer with no Stop and no way on: the rest is settled, no stale note', async () => {
  const seen = [];
  const { ui, step } = await openLate(8, 0, 100, seen);
  try {
    await until(async () => (await ready(ui.page)) === 'yes', 'sorting ends', 15000);
    assert.equal(await step.locator('[data-tree-partial]').count(), 0, 'no static "still to do" note');
    assert.equal(await step.locator('[data-tree-resting]').count(), 0);
    assert.ok(!JSON.stringify((await draftOf(ui.page)).treeResult).includes('"pending":true'));
  } finally { await ui.close(); }
});
