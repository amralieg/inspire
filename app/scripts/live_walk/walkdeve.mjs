// C84 walkdevE: REQ-472/473/474/475 on an installed build. One Value dialog run per viewport, one result row per REQ id.
// Usage: --session <finished session id>
import { mkdirSync, writeFileSync } from 'node:fs';
import * as lib from './walklib.mjs';

const a = lib.args();
const out = a.out || process.env.WALK_OUT || '.';
const SCREENS = ['desktop', 'laptop'];
const res = lib.results(out, { walk: 'C84-WALKDEVE', title: 'REQ-472..475 value dialog' });
const browser = await lib.launch();
let red = 0;
const T = (loc) => loc.first().innerText({ timeout: 1500 }).catch(() => '');
const flat = (s) => String(s).replace(/\s+/g, ' ').trim();

for (const viewport of SCREENS) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  const facts = { pages: [], texts: {}, notes: [] };
  // C85: the plan the dialog was given, so a missing line is told apart from a plan without it.
  page.on('response', async (r) => { if (r.url().includes('/api/inspire/value/case-plan') && r.request().method() === 'POST') { const j = await r.json().catch(() => null); const p = j && (j.plan || j.manual_plan); facts.planReply = { status: r.status(), keys: j ? Object.keys(j) : [], likely_value: p?.likely_value ?? null, factors: (p?.economic_factors || []).length, trend: !!p?.economic_trend, model: p?.model ?? null, model_reason: p?.model_reason ?? null, review: p?.review ? { approved: p.review.approved } : null }; } });
  try {
    await page.goto(lib.APP + `/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await lib.settle(page, 3000);
    // Results page: Value filter (REQ-472 f / REQ-474)
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
    await page.screenshot({ path: `${out}/shots/results_${viewport}.png` });
    const adv = page.getByRole('button', { name: /^Advanced/ });
    if (await adv.count()) await adv.first().click().catch(() => {});
    const filter = page.getByRole('combobox', { name: 'Value' });
    facts.valueFilter = await filter.count();
    if (facts.valueFilter) facts.valueFilterOptions = (await filter.first().locator('option').allInnerTexts()).map(flat);
    await page.screenshot({ path: `${out}/shots/REQ-474_filter_${viewport}.png` });
    // open the first use case's Value dialog
    const row = page.locator('[data-use-case-row]').first();
    await lib.settle(page, 1500);
    const opener = page.locator('[data-value-edit], [data-value-calculate]').first();
    await opener.waitFor({ timeout: 30000 });
    const editing = (await opener.getAttribute('data-value-edit')) !== null;
    await opener.scrollIntoViewIfNeeded().catch(() => {});
    await opener.click({ timeout: 10000 }).catch((e) => { facts.notes.push('opener ' + String(e.message).slice(0, 120)); });
    await page.screenshot({ path: `${out}/shots/after_open_${viewport}.png` });
    if (editing) await page.getByRole('button', { name: 'Recalculate' }).click({ timeout: 10000 }).catch(() => facts.notes.push('no Recalculate button'));
    const d = page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
    await d.waitFor({ timeout: 30000 });
    facts.title = flat(await T(d.locator('#calculate-value-title')));
    facts.steps = (await d.locator('ol[aria-label="Steps"] li').allInnerTexts().catch(() => [])).map((t) => flat(t).replace(/^[\d✓]+\s*/, ''));
    facts.grouping = await d.getByRole('radiogroup', { name: 'Grouping' }).count();
    for (let i = 0; i < 14; i++) {
      await page.waitForTimeout(i === 0 ? 20000 : 2500);
      const pg = await d.locator('[data-wizard-page]').evaluateAll((els) => els.map((e) => e.getAttribute('data-wizard-page')));
      const key = pg.join(',') || `p${i}`;
      const t = flat(await d.innerText());
      facts.pages.push(key); facts.texts[`${i}:${key}`] = t.slice(0, 1800);
      facts[`review_${i}`] = flat(await T(d.locator('[data-value-review]')));
      facts[`likely_${i}`] = flat(await T(d.locator('[data-likely-value]')));
      facts[`formula_${i}`] = await d.locator('[data-formula-line]').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
      facts[`fallback_${i}`] = flat(await T(d.locator('[data-fallback-notice]')));
      await page.screenshot({ path: `${out}/shots/dialog_${String(i).padStart(2, '0')}_${key.replace(/[^A-Za-z0-9:_-]/g, '_').slice(0, 30)}_${viewport}.png` });
      const nx = d.getByRole('button', { name: 'Next', exact: true });
      if (!(await nx.count()) || !(await nx.isEnabled({ timeout: 1500 }).catch(() => false))) break;
      await nx.click();
    }
    facts.all = flat(await d.innerText().catch(() => ''));
    facts.alerts = await d.locator('[role=alert]').allInnerTexts().catch(() => []);
  } catch (e) { facts.harness = String(e.message).split('\n')[0].slice(0, 300); }
  const all = Object.values(facts.texts).join(' || ');
  const idx = (pfx) => Object.keys(facts).filter((k) => k.startsWith(pfx)).map((k) => facts[k]);
  const fl = Object.keys(facts).filter((k) => k.startsWith('formula_')).flatMap((k) => facts[k]);
  const reviews = idx('review_').filter(Boolean), likelies = idx('likely_').filter(Boolean);
  const rows = {
    'REQ-472': [
      [reviews.some((r) => /Reviewed by Databricks AI|Not approved by a model review/.test(r)), `no review line (reviews=${JSON.stringify(reviews.slice(0, 2))})`],
      [likelies.length > 0 || /Likely value/.test(all), 'no likely value (AI) anchor'],
      [!!facts.valueFilter, 'no Value filter on Results'],
    ],
    'REQ-473': [
      [facts.steps?.length > 0 && !facts.steps.some((s) => /By group/i.test(s)), `Steps list ${JSON.stringify(facts.steps)}`],
      [facts.grouping === 0, 'Grouping radiogroup present'],
      [!/How does your business measure the value of each record\?/.test(all) && !/Which movement counts\?/.test(all), 'old measure/movement question shown'],
    ],
    'REQ-474': [
      [likelies.some((l) => /Likely value \(AI\)/.test(l)), `no "Likely value (AI)" (likely=${JSON.stringify(likelies.slice(0, 2))}, plan reply ${JSON.stringify(facts.planReply)})`],
      // FX-97 (REQ-493/494) renamed the economic trend section "Market and customer factors"; it shows only when the plan has factors.
      [/Economic trend|Market and customer factors/.test(all), `no economic trend / market factor section in the dialog (plan reply ${JSON.stringify(facts.planReply)})`],
      [(facts.valueFilterOptions || []).some((o) => /^Value: All|All/.test(o)) , `Value filter options ${JSON.stringify(facts.valueFilterOptions)}`],
    ],
    'REQ-475': [
      [fl.length > 0, 'no [data-formula-line] on any page'],
      [!/No chat model endpoint is ready in this workspace/.test(all), 'text "No chat model endpoint is ready in this workspace" shown'],
      [!/No AI model planned this value/.test(all), 'text "No AI model planned this value" shown'],
    ],
  };
  const clean = !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length;
  for (const [id, checks] of Object.entries(rows)) {
    const failures = checks.filter(([ok]) => !ok).map(([, why]) => why);
    if (facts.harness) failures.push(`harness: ${facts.harness}`);
    const r = { id: `${id}_${viewport}`, viewport, failures, ...log, rag: !failures.length && clean ? 'PASS' : 'FAIL' };
    if (r.rag !== 'PASS') red++;
    console.log(`${r.rag} ${r.id} failures=${failures.join(' | ')} console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')}`);
    res.rows.push(r);
  }
  writeFileSync(`${out}/facts_${viewport}.json`, JSON.stringify(facts, null, 1));
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
