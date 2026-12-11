// Exploration walk: dumps visible controls per screen (home -> Get Started -> wizard) so journey.mjs uses real labels.
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'explore' });
const browser = await launch();
const { page, log } = await openContext(browser, {});
const dump = async (name) => {
  const c = await page.evaluate(() => [...(document.querySelector('[role=dialog]')||document).querySelectorAll('button, a, [role=button], [role=tab], [role=checkbox], input, select, textarea, [data-wiz-step], [role=dialog]')]
    .filter((e) => e.offsetParent !== null || e.getAttribute('role') === 'dialog').map((e) => `${e.tagName.toLowerCase()}|${e.getAttribute('role') || ''}|${e.type || ''}|${e.disabled ? 'DIS' : ''}|${[...e.attributes].filter((x) => /^data-wiz|aria-(label|pressed|checked)/.test(x.name)).map((x) => `${x.name}=${x.value}`).join(' ')}|${(e.getAttribute('aria-label') || e.innerText || e.value || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 70)}`));
  const t = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 1500);
  appendFileSync(`${out}/controls.txt`, `\n=== ${name} url=${page.url().replace(APP, '')}\nTEXT: ${t}\n${c.join('\n')}\n`);
  await page.screenshot({ path: `${out}/shots/X_${name}.png` });
  console.log('dumped', name, c.length);
};
const step = async (name, fn) => { try { await fn(); } catch (e) { console.log('STEP FAIL', name, String(e.message).slice(0, 200)); appendFileSync(`${out}/controls.txt`, `\nSTEPFAIL ${name}: ${e.message.slice(0, 300)}\n`); } };
await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
await dump('home');
await step('getstarted', async () => { await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 4000); await dump('after_getstarted'); });
await step('startnew', async () => { await page.getByRole('button', { name: /Start New Discovery/ }).first().click(); await settle(page, 3000); await dump('wiz_start'); });
const next = async (n) => { await page.getByRole('button', { name: 'Next', exact: true }).click({ timeout: 8000 }); await settle(page, 2500); await dump(n); };
await step('s1', async () => { const i = page.locator('[data-wiz-step=start] input, [role=dialog] input[type=text]').first(); await i.fill('Bakery sales'); await next('wiz_path'); });
await step('s2', async () => { await page.locator('[data-wiz-path=discover]').click(); await next('wiz_data'); });
await step('s3', async () => { await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 4000); await dump('wiz_data_choose'); });
await step('s4', async () => {
  await page.getByRole('button', { name: 'Expand inspire_kinds_rc7', exact: true }).click(); await settle(page, 3000);
  await dump('wiz_data_rc7'); await page.getByRole('button', { name: /Expand .*c47_walk$/ }).click({ timeout: 15000 }); await settle(page, 3000); await dump('wiz_data_schema');
  for (const t of ['sales_transactions', 'sales_franchises', 'sales_customers']) await page.getByRole('checkbox', { name: new RegExp(t) }).first().check();
  await settle(page, 3000); await dump('wiz_data_picked');
});
for (const n of ['w6', 'w7', 'w8', 'w9', 'w10', 'w11']) {
  await step(n, async () => {
    const b = page.getByRole('button', { name: 'Next', exact: true });
    for (let k = 0; k < 10 && await b.isDisabled(); k++) await page.waitForTimeout(3000);
    await b.click(); await settle(page, 3000); await dump(n);
  });
}
writeFileSync(`${out}/home_log.json`, JSON.stringify(log));
res.save(); await browser.close();
