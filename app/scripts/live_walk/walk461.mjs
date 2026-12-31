// REQ-461: built-App check = the App is up (databricks apps get RUNNING, recorded by the builder) + a number the page shows read in the headless browser walk, and served assets = build.
// Usage: [--build index-XXXX.js]. The number: "Use cases" count vs the count of use-case rows on the page; the same App's /api/defaults says the build.
import { checks, main } from './rowwalk.mjs';
import { assetsOf, DEMO } from './c104lib.mjs';
export const spec = {
  id: 'REQ-461', title: 'Built App check: number on the page read in the browser; served assets match the build', route: () => DEMO,
  async steps(page, a) {
    await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
    a.assets = await assetsOf(page);
    const txt = await page.locator('body').innerText();
    a.shown = Number((/Use cases\s*\n\s*(\d+)/.exec(txt) || [])[1]);
    a.value = (/VALUE CALCULATED\s*\n\s*([^\n]+)/.exec(txt) || [])[1];
    a.rows = await page.locator('[data-use-case-row]').count();
    a.def = await page.evaluate(async () => { const d = await (await fetch('/api/defaults')).json(); return { skip: d.envSkipsSetupWizard, js: d.frontendBuild?.jsBundle }; });
    console.log('STATE ' + JSON.stringify({ shown: a.shown, value: a.value, rows: a.rows, def: a.def, assets: a.assets }));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.shown > 0 && a.shown === a.rows, `page number ${a.shown} vs rows ${a.rows}`);
    c.ok(a.def?.js && (a.assets || []).some((s) => s.includes(a.def.js)), `served assets ${a.assets} vs build ${a.def?.js}`);
    if (a.build) c.ok((a.assets || []).some((s) => s.includes(a.build)), `served assets lack ${a.build}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
