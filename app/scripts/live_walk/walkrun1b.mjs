// walkrun1b: explore the Value dialog on the first use case to reach a saved at-stake/saved figure (REQ-024).
import * as lib from './walklib.mjs';
const a = lib.args(); const res = lib.results(a.out, { walk: 'walkrun1b' });
const browser = await lib.launch();
const { context, page, log } = await lib.openContext(browser, { viewport: a.viewport || 'desktop' });
await page.goto(lib.APP + `/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await lib.settle(page, 3000);
const list = page.getByRole('region', { name: 'Use case list' });
await list.locator('[data-use-case-row]').first().locator('[data-row-name]').click();
await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
await page.waitForTimeout(4000); await page.screenshot({ path: `${a.out}/shots/afterclick.png` });
console.log('AFTER', (await page.locator('body').innerText()).replace(/\s+/g,' ').slice(0,1200));
const d = page.locator('[role=dialog], [aria-modal=true], [data-value-dialog]'); if (!(await d.count())) { console.log('NODIALOG'); await browser.close(); process.exit(0); }
for (let i = 0; i < 8; i++) {
  await page.waitForTimeout(4000);
  const txt = (await d.last().innerText()).replace(/\s+/g, ' ');
  const btns = await d.last().getByRole('button').evaluateAll((b) => b.map((x) => x.innerText.trim() + (x.disabled ? '[off]' : '')));
  console.log('STEP', i, txt.slice(0, 700), '| BUTTONS', JSON.stringify(btns));
  await page.screenshot({ path: `${a.out}/shots/valuestep${i}.png` });
  const next = d.last().getByRole('button', { name: /^(Next|Save|Calculate|Done|Finish|Use these)/ }).first();
  if (!(await next.count()) || await next.isDisabled()) break;
  await next.click().catch((e) => console.log('CLICKFAIL', e.message.slice(0, 120)));
}
console.log('LOG', JSON.stringify(log).slice(0, 600));
await browser.close(); res.save();
