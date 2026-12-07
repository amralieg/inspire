// Explore 2: for each use case row open Build MVP, step to the last step (Build), dump text + controls, Cancel. Never presses Build.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session;
const from = Number(a.from || 0), to = Number(a.to || 15);
const res = results(out, { walk: 'refusal-explore2', session });
const browser = await launch();
const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const { page } = ctx;
const dump = async (name, shot) => {
  await settle(page, 2000);
  if (shot) await page.screenshot({ path: `${out}/shots/${name}.png` }).catch(() => {});
  const d = page.locator('[role=dialog]').first();
  const t = await d.innerText().catch(() => '(no dialog)');
  const c = await d.evaluate((root) => [...root.querySelectorAll('button, a, input, [data-wiz-step]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 70)}|${[...e.attributes].filter((x) => x.name.startsWith('data-')).map((x) => x.name).join(',')}`).join('\n')).catch(() => '');
  writeFileSync(`${out}/${name}.txt`, `URL ${page.url()}\n${t.slice(0, 4000)}\n---CONTROLS\n${c}`);
};
await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
for (let i = from; i < to; i++) {
  try {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
    const b = page.getByRole('button', { name: 'Build MVP', exact: true });
    if (i >= await b.count()) break;
    await b.nth(i).click();
    await page.getByText('Loading the use case').waitFor({ state: 'detached', timeout: 60000 }).catch(() => {});
    await dump(`u${i}_s1`, true);
    for (let s = 2; s <= 4; s++) {
      const n = page.getByRole('dialog').getByRole('button', { name: /^(Next|Continue)/ }).first();
      if (!(await n.count()) || (await n.isDisabled())) break;
      await n.click(); await settle(page, 3000); await dump(`u${i}_s${s}`, s === 4);
    }
    console.log(`uc ${i} done`);
  } catch (e) { console.log(`uc ${i} error ${e.message.split('\n')[0]}`); }
  await page.keyboard.press('Escape').catch(() => {});
}
await browser.close(); res.save();
