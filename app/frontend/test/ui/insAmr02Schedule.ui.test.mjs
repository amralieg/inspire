import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, dataToResults, goToStep, openUi, startMvp } from './uiSupport.mjs';

const OWNER = ['owner', 'example.com'].join('@');

test.after(closeBrowser);

function submittedSpec(made) {
  const inserts = made.sqlCalls.filter((c) => String(c.sql).includes('INSERT INTO') && (c.parameters || []).some((p) => p.name === 'spec'));
  assert.equal(inserts.length, 1);
  return JSON.parse(inserts[0].parameters.find((p) => p.name === 'spec').value);
}

async function toBuildStep(page) {
  await goToStep(page, 'Data');
  await dataToResults(page);
  await goToStep(page, 'Review & build');
}

test('INS-AMR-02: build wizard schedule control', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' } });
  const { page, made } = ui;
  try {
    for (const [width, height] of [[390, 844], [1440, 900]]) {
      for (const colorScheme of ['light', 'dark']) {
        await page.setViewportSize({ width, height });
        await page.emulateMedia({ colorScheme });
        await toBuildStep(page);
        const pane = page.getByRole('region', { name: 'Build schedule', exact: true });
        await pane.waitFor();
        assert.equal(await pane.getByLabel('Run schedule', { exact: true }).inputValue(), 'daily', `${width}px ${colorScheme}: the schedule starts on Daily`);
        assert.equal(await pane.getByLabel(/^Run time/).inputValue(), '06:00', `${width}px ${colorScheme}: at 06:00`);
      }
    }
    const pane = page.getByRole('region', { name: 'Build schedule', exact: true });
    await pane.getByLabel(/^Run time/).fill('07:30');
    await startMvp(page);
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    assert.deepEqual([submittedSpec(made).schedule.enabled, submittedSpec(made).schedule.cron], [true, '0 30 7 * * ?'], 'another time reaches the spec');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('INS-AMR-02: build wizard schedule control, No schedule builds a job with no schedule', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' } });
  const { page, made } = ui;
  try {
    await toBuildStep(page);
    await page.getByRole('region', { name: 'Build schedule', exact: true }).getByLabel('Run schedule', { exact: true }).selectOption('off');
    assert.equal(await page.getByLabel(/^Run time/).count(), 0, 'no schedule, no time to pick');
    await startMvp(page);
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    assert.equal(submittedSpec(made).schedule.enabled, false);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
