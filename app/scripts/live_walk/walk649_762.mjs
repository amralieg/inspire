// REQ-649 and REQ-762 (hw22r2): on an installed build, drive the Start wizard.
// REQ-649: "Find suitable data" and "I'll choose it myself" differ only in which tables they pick; the steps after the table choice are the same on both paths.
// REQ-762: the Match Use Cases route is reachable from the first step of the discovery wizard and opens its own steps.
// Usage: --build ASSET_HASH (the built index asset hash, checked against the served page).
import { checks, main } from './rowwalk.mjs';

async function openWizard(page) {
  await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
  await page.locator('[data-wiz-step="start"]').waitFor({ state: 'visible', timeout: 30000 });
  await page.getByLabel('Business Name').fill('Walk Co');
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.locator('[data-wiz-step="path"]').waitFor({ timeout: 20000 });
}
const pills = (page) => page.locator('ol[aria-label=Steps] li').allInnerTexts().then((l) => l.map((t) => t.replace(/\s+/g, ' ').trim()));
const stepIds = (page) => page.locator('[data-wiz-step]').evaluateAll((els) => els.map((e) => e.getAttribute('data-wiz-step')));
const served = (page) => page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((s) => /assets\//.test(s || '')));
async function checkServed(page, a, c) {
  a.served = await served(page); console.log('SERVED ' + JSON.stringify(a.served));
  if (a.build) c.ok(a.served.some((s) => s.includes(String(a.build))), `served assets ${a.served.join(',')} do not contain build ${a.build}`);
}

export const spec649 = {
  id: 'REQ-649', title: 'Find and choose paths share the same steps after the table choice', needs: [], route: () => '/#/home',
  async steps(page, a) {
    await openWizard(page);
    await page.locator('[data-wiz-path="discover"]').click();
    await page.getByRole('button', { name: /^Next/ }).click();
    await page.locator('[data-wiz-kind]').first().waitFor({ timeout: 20000 });
    a.kinds = {};
    for (const k of ['find', 'choose']) {
      await page.locator(`[data-wiz-kind="${k}"]`).click(); await page.waitForTimeout(1500);
      a.kinds[k] = { pills: await pills(page), steps: await stepIds(page) };
      await page.screenshot({ path: `${a.out}/shots/REQ-649_${k}_${page.viewportSize().width}.png` }).catch(() => {});
    }
    console.log('KINDS ' + JSON.stringify(a.kinds));
  },
  async expect(page, a) {
    const c = checks(); await checkServed(page, a, c);
    const f = a.kinds.find, ch = a.kinds.choose;
    c.ok(f.pills.length > 2 && ch.pills.length > 2, `a path shows too few step pills: find=${f.pills.length} choose=${ch.pills.length}`);
    // The steps after the data step must be the same list of names on both paths.
    const tail = (p) => { const i = p.findIndex((t) => /data/i.test(t)); return i < 0 ? null : p.slice(i + 1).map((t) => t.replace(/^\d+\.\s*/, '')); };
    const tf = tail(f.pills), tc = tail(ch.pills);
    c.ok(tf && tc, `no Data step pill: find=${JSON.stringify(f.pills)} choose=${JSON.stringify(ch.pills)}`);
    if (tf && tc) c.ok(JSON.stringify(tf) === JSON.stringify(tc), `steps after the table choice differ: find=${JSON.stringify(tf)} choose=${JSON.stringify(tc)}`);
    return c.failures;
  },
};

export const spec762 = {
  id: 'REQ-762', title: 'Match Use Cases route is reachable from the discovery wizard and opens its own steps', needs: [], route: () => '/#/home',
  async steps(page, a) {
    await openWizard(page);
    a.paths = await page.locator('[data-wiz-path]').evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-wiz-path'), text: e.innerText.replace(/\s+/g, ' ').trim() })));
    await page.locator('[data-wiz-path="match"]').click();
    a.pillsMatch = await pills(page);
    await page.getByRole('button', { name: /^Next/ }).click();
    await page.waitForTimeout(2500);
    a.afterNext = { steps: await stepIds(page), pills: await pills(page), text: (await page.locator('[role=dialog]').first().innerText()).replace(/\s+/g, ' ').slice(0, 400) };
    console.log('MATCH ' + JSON.stringify({ paths: a.paths, pills: a.pillsMatch, after: a.afterNext }));
  },
  async expect(page, a) {
    const c = checks(); await checkServed(page, a, c);
    c.ok(a.paths.some((p) => p.id === 'match' && /Match use cases/i.test(p.text)), `no Match Use Cases card on the path step: ${JSON.stringify(a.paths)}`);
    c.ok(a.afterNext.steps.some((s) => s && s !== 'path' && s !== 'start'), `Next on the Match route opens no new step: ${JSON.stringify(a.afterNext)}`);
    c.ok(!/error|something went wrong/i.test(a.afterNext.text), `the Match step shows an error: ${a.afterNext.text}`);
    return c.failures;
  },
};
