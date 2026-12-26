// REQ-634: drives the Implement wizard of ONE use case in a browser as the walk SP (no direct API calls).
// Usage: --session <Discover session id> [--email <alert recipient; the alert step refuses to go on without one>] [--uc <use case id>] [--out dir]. Opens #/build/<session>, opens the first use case in Build,
// ticks dashboard, Genie, App and alert, presses Next to the end, then "Build with these choices". Writes a screenshot and the visible control names after each step.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';

export const OUTPUTS = ['dashboard', 'genie_space', 'app', 'alert'];
export const BUILD = /^(Build with these choices|All Good, Build it Now)$/;
export const NEXT = /^Next$/;
// The button that opens the wizard: first build, or a rebuild after the MVP stopped.
export const START = /^(Start Use Case MVP|Change choices and build again)/;
// Pure: which control to press given the visible button names. Build wins over Next; null when neither is there.
export function nextAction(names) {
  if (names.some((n) => BUILD.test(n))) return 'build';
  if (names.some((n) => NEXT.test(n))) return 'next';
  return null;
}

// Pure: the output cards to click. The checkbox is the button [data-output-card] (aria-checked); the wrapper [data-output] carries no state, so only an unchecked, enabled card of OUTPUTS is clicked.
export function tickPlan(cards) { return cards.filter((c) => OUTPUTS.includes(c.id) && c.checked === 'false' && !c.disabled).map((c) => c.id); }
// Pure: names of the controls that can be pressed now. A button that is disabled (the final one is, while "Checking access..." runs) is not an action yet.
export function enabledNames(list) { return list.filter((b) => !b.disabled && b.ariaDisabled !== 'true').map((b) => b.name).filter(Boolean); }
async function names(page) { return enabledNames(await page.getByRole('button').evaluateAll((l) => l.filter((b) => b.offsetParent).map((b) => ({ name: (b.getAttribute('aria-label') || b.innerText || '').trim().slice(0, 60), disabled: b.disabled, ariaDisabled: b.getAttribute('aria-disabled') })))); }

async function main() {
  const a = args();
  const res = results(a.out, { walk: 'implement', session: a.session });
  const browser = await launch();
  const { context, page, log } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
  const trail = [];
  const shot = async (id) => { await page.screenshot({ path: `${a.out}/shots/${id}.png` }).catch(() => {}); trail.push({ id, buttons: await names(page).catch(() => []) }); };
  let rag = 'FAIL'; let detail = '';
  try {
    await page.goto(`${APP}/#/build/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 6000); await shot('I01_build');
    // Build page: pick the first use case in the list, then press Start Use Case MVP.
    await page.getByRole('button', { name: /(meets your quality bar|below your bar)/i }).first().click(); await settle(page, 2000); await shot('I02_list');
    await page.getByRole('button', { name: START }).first().click(); await settle(page, 4000);
    await shot('I03_wizard');
    for (let step = 0; step < 12; step++) {
      for (const id of tickPlan(await page.locator('[data-output-card]').evaluateAll((l) => l.map((b) => ({ id: b.getAttribute('data-output-card'), checked: b.getAttribute('aria-checked'), disabled: b.disabled }))))) await page.locator(`[data-output-card="${id}"]`).first().click().catch(() => {});
      if (a.email) { const box = page.locator('[data-output="alert"] input').first(); if (await box.count() && !(await box.inputValue().catch(() => ''))) await box.fill(String(a.email)).catch(() => {}); }
      let act = nextAction(await names(page));
      for (let w = 0; !act && w < 45; w++) { await page.waitForTimeout(2000); act = nextAction(await names(page)); } // the last step checks access first: its button stays disabled until the check ends
      await shot(`I1${String(step).padStart(2, '0')}_step`);
      if (act === 'build') { await page.getByRole('button', { name: BUILD }).click(); await settle(page, 5000); await shot('I90_submitted'); rag = 'PASS'; detail = 'Build with these choices pressed'; break; }
      if (act === 'next') { await page.getByRole('button', { name: NEXT }).click(); await settle(page, 2000); continue; }
      detail = 'no Next or Build control on this step'; break;
    }
    detail ||= 'wizard did not reach the build step in 12 steps';
    detail += ` | text: ${(await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 300)}`;
  } catch (e) { detail = `harness: ${String(e.message).split('\n')[0].slice(0, 300)}`; }
  res.rows.push({ id: 'IMPL_submit', rag, detail, trail, ...log });
  writeFileSync(`${a.out}/trail.json`, JSON.stringify(trail, null, 1));
  await context.close(); await browser.close(); res.save();
  process.exit(rag === 'PASS' ? 0 : 1);
}
if (process.argv[1] && process.argv[1].endsWith('walkimplement.mjs')) main();
