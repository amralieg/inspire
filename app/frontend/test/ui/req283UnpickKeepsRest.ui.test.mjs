import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s', 'x'] },
  tables: { 'main.s': ['orders'], 'main.x': ['stock'] },
};

test('REQ-283: unpicking schemas leaves exactly what is still picked, never the whole catalog', async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    await page.locator('button[title="x"]').click();
    await idle(page);
    assert.equal(await page.getByText('2 schemas', { exact: true }).count() > 0, true, 'both schema picks read as 2 schemas');
    await page.locator('button[title="s"]').click();
    await idle(page);
    assert.equal(await page.getByText('1 schema', { exact: true }).count() > 0, true, 'one schema is left in scope');
    assert.equal(await page.getByText(/whole catalog/).count(), 0, 'no line calls the catalog whole');
    await page.locator('button[title="x"]').click();
    await idle(page);
    assert.equal(await page.getByText(/whole catalog/).count(), 0, 'with every schema unpicked no line calls the catalog whole');
    await page.getByText('Nothing picked yet', { exact: true }).waitFor({ timeout: 15000 });
    await page.locator('button[title="x"]').click();
    await idle(page);
    assert.equal(await page.getByText('1 schema', { exact: true }).count() > 0, true, 'the schema picked again is the one schema in scope');
    await page.getByRole('button', { name: 'Start run' }).click();
    await page.locator('[data-launch-run-unsaved]').click();
    await until(() => made.launches.length === 1, 'the launch was sent once');
    assert.equal(made.launches[0].params['01_uc_metadata'], 'main.x', 'the run reads exactly the schema still picked');
  } finally {
    await ui.close();
  }
});
