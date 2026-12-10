// Read-only exploration for cujc_wizardrows.mjs: dumps every wizard step (Standard and Advanced) of one use case: text, buttons, data-* hooks, inputs. Never presses Build.
// Args: --out dir --name c47c_run1 --session 1796675406462621738 --vp desktop --theme light
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, APP } from './walklib.mjs';

const a = args(); const out = a.out; const NAME = a.name || 'c47c_run1'; const SESSION = a.session || '1796675406462621738';
const browser = await launch();
const ctx = await openContext(browser, { viewport: a.vp || 'desktop', theme: a.theme || 'light' });
const { page } = ctx;
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const dlg = () => page.getByRole('dialog').filter({ hasText: 'START USE CASE MVP' }).last();
const dump = async (tag) => {
  const d = dlg();
  const info = await d.evaluate((el) => ({
    hooks: [...new Set([...el.querySelectorAll('*')].flatMap((e) => [...e.attributes].filter((x) => x.name.startsWith('data-')).map((x) => x.name)))],
    buttons: [...el.querySelectorAll('button')].map((b) => `${(b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 60)}${b.disabled ? ' [disabled]' : ''}`),
    inputs: [...el.querySelectorAll('input,textarea,select')].map((i) => `${i.tagName}:${i.type || ''}:${i.name || i.getAttribute('aria-label') || i.id || ''}=${(i.value || '').slice(0, 40)}${i.checked ? ' [checked]' : ''}`),
    scroll: [...el.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)).map((e) => `${e.tagName}${e.getAttribute('data-vibes') !== null ? '[data-vibes]' : ''} ${e.scrollHeight}>${e.clientHeight}`),
  })).catch((e) => ({ err: String(e) }));
  writeFileSync(`${out}/${tag}.txt`, `${await d.innerText().catch(() => '')}\n---INFO\n${JSON.stringify(info, null, 1)}`);
  await page.screenshot({ path: `${out}/${tag}.png` }).catch(() => {});
};
const nextStep = async () => {
  const n = dlg().getByRole('button', { name: /^Next/ }).first();
  for (let k = 0; k < 20 && (await n.isDisabled()); k++) await page.waitForTimeout(3000);
  if (await n.isDisabled()) return false;
  await n.click(); await settle(page, 2500);
  await page.getByText(/Counting the rows/).waitFor({ state: 'detached', timeout: 60000 }).catch(() => {});
  return true;
};
let picked = false;
const walk = async (path) => {
  for (let s = 0; s < 14; s++) {
    await page.getByText(/Checking access…/).first().waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
    await page.getByText(/Counting the rows|Checking the data/).first().waitFor({ state: 'detached', timeout: 60000 }).catch(() => {});
    await dump(`${path}_s${s}`);
    const last = (await dlg().getByRole('button', { name: /^Next/ }).count()) === 0;
    note(`${path} step ${s} last=${last}`);
    if (path === 'adv' && !picked && (await dlg().getByText('Create a new App', { exact: true }).count())) {
      picked = true; await dlg().getByText('Create a new App', { exact: true }).first().click(); await settle(page, 1500); await dump(`${path}_s${s}_new`);
    }
    if (last) {
      if (path === 'adv' && (await dlg().locator('[data-mvp-value]').getByRole('button', { name: 'Edit' }).count())) {
        await dlg().locator('[data-mvp-value]').getByRole('button', { name: 'Edit' }).first().click(); await settle(page, 3000);
        writeFileSync(`${out}/adv_edit_value.txt`, (await page.getByRole('dialog').last().innerText().catch(() => '')) + '\n---HTML\n' + (await page.getByRole('dialog').last().innerHTML().catch(() => '')).slice(0, 20000));
        await page.screenshot({ path: `${out}/adv_edit_value.png` });
      }
      break;
    }
    if (!(await nextStep())) { note(`${path} Next disabled at step ${s}`); break; }
  }
};
try {
  await page.goto(APP + '/', { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
  await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
  const sm = page.getByRole('button', { name: /^Show \d+ more run/ });
  const open = page.getByRole('button', { name: `Open run ${NAME}` });
  await open.or(sm).first().waitFor({ timeout: 240000 });
  if (!(await open.count())) { await sm.click(); await settle(page, 1500); }
  const nOpen = await open.count(); let hit = false;
  for (let i = 0; i < nOpen && !hit; i++) {
    await open.nth(i).click({ timeout: 10000 });
    await page.getByRole('checkbox', { name: /^Select (?!all)/ }).first().waitFor({ state: 'attached', timeout: 180000 });
    if (page.url().includes(SESSION)) { hit = true; break; }
    await page.getByRole('button', { name: /^01\b/ }).click(); await settle(page, 2500);
    if (!(await open.count())) { await sm.click().catch(() => {}); await settle(page, 1500); }
  }
  note(`run opened hit=${hit} ${page.url().replace(APP, '')}`);
  const tabs = await page.getByRole('button', { name: /^0\d\b/ }).allInnerTexts();
  writeFileSync(`${out}/tabs.txt`, JSON.stringify(tabs));
  await page.screenshot({ path: `${out}/run_open.png` });
  writeFileSync(`${out}/review_tab.txt`, (await page.locator('body').innerText()).slice(0, 8000));
  await page.getByRole('button', { name: /^04\b/ }).click();
  await page.getByRole('button', { name: /Trace Revenue Swings to Drivers/ }).first().waitFor({ timeout: 180000 });
  await page.getByRole('button', { name: /Trace Revenue Swings to Drivers/ }).first().click(); await settle(page, 2500);
  writeFileSync(`${out}/build_tab.txt`, (await page.locator('body').innerText()).slice(0, 12000));
  await page.screenshot({ path: `${out}/build_tab.png`, fullPage: true });
  const btns = await page.getByRole('button').allInnerTexts(); writeFileSync(`${out}/build_buttons.txt`, btns.join('\n'));
  await page.getByRole('button', { name: 'Start Use Case MVP with Genie' }).first().click();
  for (let k = 0; k < 4; k++) {
    await page.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
    const t = page.locator('[data-wizard-load-error] button'); if (!(await t.count())) break;
    await t.click(); await page.waitForTimeout(2000);
  }
  await dlg().getByRole('button', { name: /^Next/ }).first().waitFor({ timeout: 60000 });
  await walk('std');
  // Advanced path: step bar jump back to 1 and choose Advanced
  await dlg().locator('[data-step-go=how]').click(); await settle(page, 1500);
  await dlg().getByText('Advanced MVP build settings').first().click(); await settle(page, 1000);
  await walk('adv');
} catch (e) { note(`crash ${String(e.message).split('\n')[0].slice(0, 300)}`); await page.screenshot({ path: `${out}/crash.png` }).catch(() => {}); }
writeFileSync(`${out}/results.json`, JSON.stringify({ log: ctx.log, rows: [] }));
await browser.close();
