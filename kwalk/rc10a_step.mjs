// rc10a: walk the MVP-A wizard one screen at a time. Usage: node rc10a_step.mjs <UC> <actions as JSON array>
// actions: ["check:Genie Agent","check:App","click:Next","dump","screen"]
import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const UC = process.argv[2];
const acts = JSON.parse(process.argv[3]);
const OUT = '<MAC_HOME>/claude/inspire/kwalk/runs/rc10a_mvp';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: false, outDir: OUT });
const { page } = s;
await page.goto(`${APP}/#/build/5199055717730997259/${UC}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(12000);
await page.getByRole('button', { name: new RegExp(process.env.BTN || 'Start Use Case MVP with Genie', 'i') }).first().click({ timeout: 60000 });
await page.waitForTimeout(6000);
const stepText = async () => {
  const body = await page.locator('body').innerText();
  const i = body.indexOf('Step ');
  const j = body.search(/Step \d of 9/);
  return j >= 0 ? body.slice(j, j + 3500) : body.slice(-3500);
};
for (const a of acts) {
  const [kind, ...rest] = a.split(':');
  const arg = rest.join(':');
  try {
    if (kind === 'check') {
      const cb = page.getByRole('checkbox', { name: arg }).filter({ visible: true }).first();
      if (await cb.count()) { if (!(await cb.isChecked().catch(() => false))) await cb.click({ force: true }); }
      else await page.getByText(arg, { exact: true }).filter({ visible: true }).first().click();
    } else if (kind === 'uncheck') {
      const lab = page.getByLabel(arg, { exact: false }).first();
      if (await lab.count()) await lab.uncheck({ force: true });
    } else if (kind === 'click') {
      await page.getByRole('button', { name: arg, exact: true }).filter({ visible: true }).first().click();
    } else if (kind === 'clicktext') {
      await page.getByText(arg, { exact: true }).filter({ visible: true }).first().click();
    } else if (kind === 'fill') {
      const [label, val] = arg.split('=');
      const box = page.getByLabel(label, { exact: false }).filter({ visible: true }).first();
      await box.fill(val);
    } else if (kind === 'ph') {
      const [ph, val] = arg.split('=');
      await page.getByPlaceholder(ph).filter({ visible: true }).first().fill(val);
    } else if (kind === 'btn') {
      await page.getByRole('button', { name: arg, exact: true }).filter({ visible: true }).first().click();
    } else if (kind === 'sel') {
      const [label, val] = arg.split('=');
      await page.getByRole('combobox').filter({ visible: true }).first().selectOption({ label: val });
    } else if (kind === 'clickpart') {
      await page.getByText(arg).filter({ visible: true }).first().click();
    } else if (kind === 'selidx') {
      await page.getByRole('combobox').filter({ visible: true }).last().selectOption({ index: Number(arg) });
    } else if (kind === 'eval') {
      const r = await page.evaluate(arg);
      console.log('EVAL ' + JSON.stringify(r).slice(0, 2500));
    } else if (kind === 'wait') {
      await page.waitForTimeout(Number(arg));
    } else if (kind === 'dump') {
      console.log('--- DUMP ---\n' + (await stepText()));
    } else if (kind === 'shot') {
      await page.screenshot({ path: `${OUT}/${arg}.png` });
    }
  } catch (e) {
    console.log('ACTION FAILED', a, String(e.message).split('\n')[0].slice(0, 300));
  }
  await page.waitForTimeout(1200);
}
console.log('PAGE ERRORS', s.pageErrors.slice(0, 5));
await s.close();
