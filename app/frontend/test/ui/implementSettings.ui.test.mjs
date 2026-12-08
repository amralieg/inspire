import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, closeValueDialog, dataToResults, goToMeasureImpact, goToStep, onStep, openAdvanced, openFolded, openUi, startMvp, toAppAccess, POLICIED_SOURCE } from './uiSupport.mjs';

const OWNER = ['owner', 'example.com'].join('@');
const PAT = ['pat', 'example.com'].join('@');
const LEE = ['lee', 'example.com'].join('@');
const OPS = ['ops', 'example.com'].join('@');
const SHARE_PROBLEM = 'the share of records to hold back must be 1% to 50%';
const NO_LAKEBASE = { 'GET /api/2.0/postgres/projects': [{ projects: [] }, 200] };

test.after(closeBrowser);

// Value at stake has its own Next per section; the footer Next is the last one on the page.
const next = (page) => page.getByRole('button', { name: 'Next' }).last().click();
const footerErrors = (page) => page.locator('[role="alert"] p').allTextContents();
const advanced = (page, what = 'delivery settings') => page.getByRole('button', { name: new RegExp(`^(Change|Close) ${what}$`) });

async function toResults(page) {
  await goToStep(page, 'Data');
  await dataToResults(page);
}

async function startWhenReady(page) {
  await startMvp(page);
  await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
}

function submittedSpec(made) {
  const inserts = made.sqlCalls.filter((c) => String(c.sql).includes('INSERT INTO') && (c.parameters || []).some((p) => p.name === 'spec'));
  assert.equal(inserts.length, 1);
  return JSON.parse(inserts[0].parameters.find((p) => p.name === 'spec').value);
}

async function throughApp(page) {
  await toAppAccess(page);
  await page.getByRole('region', { name: 'App access' }).getByRole('radio', { name: /^Internal data/ }).check();
  await goToStep(page, 'Where it lives');
  await openFolded(page, 'App look');
}

test('a build left alone holds back 10% to measure impact and sends no App owners', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' } });
  const { page, made } = ui;
  try {
    await toResults(page);
    await goToStep(page, 'What to build');
    await startWhenReady(page);
    const spec = submittedSpec(made);
    assert.deepEqual(spec.holdout, { enabled: true, share: 0.1 }, 'the holdout starts on, where its Recommended badge sits');
    assert.deepEqual(spec.outputs.app_owners, []);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('Measure impact, a screen of Measure, starts ticked with its badge, takes a share from 1% to 50% at 10% by default, and sends what the person typed', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' } });
  const { page, made } = ui;
  try {
    await toResults(page);
    await goToMeasureImpact(page);
    const impact = page.getByRole('group', { name: 'Measure impact' });
    const box = impact.getByRole('checkbox', { name: /^Hold back a share of records to measure impact\./ });
    assert.equal(await box.isChecked(), true, 'it starts on, where its Recommended badge sits');
    assert.equal(await impact.locator('[data-choice="holdout"] [data-recommended]').count(), 1, 'Measure impact keeps its own Recommended, one per question');
    await impact.getByText('Inspire leaves the held-back records alone, so it can compare their results with the records people acted on.', { exact: false }).waitFor();
    await box.uncheck();
    assert.equal(await impact.getByRole('spinbutton').count(), 0, 'no share to type while it is off');
    await box.check();
    await page.getByRole('button', { name: 'Change hold back share', exact: true }).click();
    const share = page.getByRole('spinbutton', { name: 'Share of records held back, in percent' });
    assert.equal(await share.inputValue(), '10');
    await page.getByText('picked at random and kept the same on every run', { exact: false }).waitFor();
    assert.doesNotMatch(await impact.textContent(), /\u2014|\u2013/);
    await share.fill('60');
    await impact.getByText(SHARE_PROBLEM, { exact: true }).waitFor();
    // REQ-457: Measure is not a step; the dialog closes and Build refuses with the problem on the last step, then the dialog reopens on the hold-back decision.
    await closeValueDialog(page);
    await page.getByRole('button', { name: 'All Good, Build it Now', exact: true }).click();
    await page.locator('[role="alert"] p', { hasText: SHARE_PROBLEM }).waitFor();
    assert.equal(ui.made.jobs.length, 0, 'a share above half the records stops the build');
    await goToMeasureImpact(page);
    if (!(await share.count())) await page.getByRole('button', { name: 'Change hold back share', exact: true }).click();
    await share.fill('');
    await page.locator('[role="alert"] p', { hasText: SHARE_PROBLEM }).waitFor();
    await box.uncheck();
    assert.deepEqual(await footerErrors(page), [], 'turning it off clears the share problem with it');
    await box.check();
    assert.equal(await share.inputValue(), '10', 'turning it back on starts again from the default');
    await share.fill('25');
    assert.equal(await impact.getByText(SHARE_PROBLEM).count(), 0);
    await goToStep(page, 'What to build');
    await startWhenReady(page);
    assert.deepEqual(submittedSpec(made).holdout, { enabled: true, share: 0.25 });
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('a Measure impact share set on Measure is still there after Run it, and the build sends it', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' } });
  const { page, made } = ui;
  const share = () => page.getByRole('spinbutton', { name: 'Share of records held back, in percent' });
  const openShare = async () => { if (await share().count() === 0) await page.getByRole('button', { name: 'Change hold back share', exact: true }).click(); };
  try {
    await toResults(page);
    await goToMeasureImpact(page);
    await openShare();
    await share().fill('25');
    await goToStep(page, 'Run it');
    assert.equal(await page.getByRole('group', { name: 'Measure impact' }).count(), 0, 'Run it no longer shows Measure impact (must-exclude)');
    await goToMeasureImpact(page);
    await openShare();
    assert.equal(await share().inputValue(), '25', 'the share typed on Measure impact is still there after Run it');
    await goToStep(page, 'What to build');
    await startWhenReady(page);
    assert.deepEqual(submittedSpec(made).holdout, { enabled: true, share: 0.25 });
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('every list field keeps the comma or new line a person types, and sends each item', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, responses: NO_LAKEBASE, policies: POLICIED_SOURCE });
  const { page, made } = ui;
  try {
    const keeps = async (typed) => {
      for (const [field, text] of typed) {
        await field.fill('');
        await field.pressSequentially(text);
        assert.equal(await field.inputValue(), text, `the field keeps "${JSON.stringify(text)}" as typed`);
      }
    };
    await toResults(page);
    await goToStep(page, 'Review & build');
    await page.getByRole('button', { name: 'Change failure emails', exact: true }).click();
    await keeps([[page.getByLabel('Failure emails (comma separated; leave empty to email no one)'), `${OWNER}, ${OPS}`]]);
    await goToStep(page, 'What to build');
    for (const name of [/^Dashboard/, /^Alert/]) await page.getByRole('checkbox', { name }).check();
    await advanced(page).click();
    await keeps([
      [page.getByPlaceholder('Filter widgets, comma separated'), 'top_k, region'],
      [page.getByPlaceholder('Up to 5 questions, one per line'), 'Who left?\nWho stays?'],
      [page.getByLabel('Email recipients (comma separated)'), `${OPS}, ${OWNER}`],
    ]);
    await throughApp(page);
    await startWhenReady(page);
    const spec = submittedSpec(made);
    assert.deepEqual(spec.outputs.dashboard_filters, ['top_k', 'region']);
    assert.deepEqual(spec.outputs.genie_questions, ['Who left?', 'Who stays?']);
    assert.deepEqual(spec.outputs.alert_recipients, [OPS, OWNER]);
    assert.deepEqual(spec.schedule.failure_emails, [OWNER, OPS]);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('failure emails start empty and the summary says no one is emailed until addresses are typed (C47-OPS-03, C47-CUJ-C-F14, D-AMR-03)', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, responses: NO_LAKEBASE });
  const { page, made } = ui;
  try {
    await toResults(page);
    await goToStep(page, 'Review & build');
    const row = page.locator('[data-setting="Failure emails"]');
    const text = async () => (await row.innerText()).replace(/\s+/g, ' ');
    assert.match(await text(), /none \(no one is emailed\)/, 'the summary says plainly that no one is emailed');
    assert.doesNotMatch(await text(), /decision owner/i, 'the summary never claims the decision owner is emailed');
    await page.getByRole('button', { name: 'Change failure emails', exact: true }).click();
    const field = page.getByLabel('Failure emails (comma separated; leave empty to email no one)');
    assert.equal(await field.inputValue(), '', 'the failure email field starts empty');
    await field.fill(OPS);
    assert.match(await text(), new RegExp(OPS), 'typed addresses show in the summary');
    assert.doesNotMatch(await text(), /no one is emailed/);
    await field.fill('');
    assert.match(await text(), /none \(no one is emailed\)/, 'clearing the field goes back to no one');
    await goToStep(page, 'What to build');
    await startWhenReady(page);
    assert.deepEqual(submittedSpec(made).schedule.failure_emails, []);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('the alert row keeps its threshold short and its lists as wide as their choices, not the width of the dialog', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' } });
  const { page } = ui;
  try {
    await toResults(page);
    await goToStep(page, 'What to build');
    await page.getByRole('checkbox', { name: /^Alert/ }).check();
    await advanced(page).click();
    const width = async (locator) => Math.round((await locator.boundingBox()).width);
    const threshold = page.getByRole('spinbutton');
    assert.equal(await threshold.count(), 1);
    assert.ok(await width(threshold) <= 100, `the threshold is a short number field (${await width(threshold)} px)`);
    for (const value of ['act_now', '>=', 'fixed']) {
      const list = page.locator('select', { has: page.locator(`option[value="${value}"]`) });
      assert.ok(await width(list) < 300, `the list holding ${value} is as wide as its choices (${await width(list)} px)`);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('App owners are typed under Advanced settings like alert recipients, checked as emails, and sent once each, only with an App', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, responses: NO_LAKEBASE, policies: POLICIED_SOURCE });
  const { page, made } = ui;
  try {
    await toResults(page);
    await goToStep(page, 'What to build');
    await advanced(page).click();
    const owners = page.getByLabel('App owners (comma separated)');
    await owners.waitFor();
    // REQ-514: the App is always built, so there is no App checkbox to clear; the owners box stays.
    assert.equal(await page.getByRole('checkbox', { name: /^App/ }).count(), 0, 'the App is not an option');
    await page.getByText('You can always change this use case\u2019s settings and assumptions in the App and run it now. Add the work emails of other people who may do the same.').waitFor();
    assert.equal(await owners.inputValue(), '', 'nobody else unless named');
    await owners.pressSequentially(`${PAT}, nope`);
    assert.equal(await owners.inputValue(), `${PAT}, nope`);
    await next(page);
    await page.locator('[role="alert"] p', { hasText: 'App owners must be email addresses: nope' }).waitFor();
    assert.equal(await page.locator('[aria-current="step"]').textContent(), '2. What to deliver');
    await owners.fill(`${PAT}, ${PAT.toUpperCase()}, ${LEE}`);
    await throughApp(page);
    await startWhenReady(page);
    assert.deepEqual(submittedSpec(made).outputs.app_owners, [PAT, LEE], 'each person once, in the order typed');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
