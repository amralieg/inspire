// REQ-634: the generated App (T-APP-01..05, T-USE-01..05), its dashboard (R03), Genie space (R04), alert (R05) and App (R06) each load with data and no visual defect.
// Usage: --genapp <generated App URL> [--dash <dashboard URL>] [--genie <Genie space URL>] [--alert <alert URL>]. The walk token must be allowed on each host. Routes are absolute: spec.route returns the App path.
// Row ids: R03 dashboard, R04 Genie, R05 alert, R06 generated App. Each surface is opened, screenshotted per viewport (shots/<row>_<viewport>.png) and judged by decide(): pure, so a node test drives it on canned DOM.
import { checks, main } from './rowwalk.mjs';
export const BAD = /(Traceback|Something went wrong|Internal Server Error|Application error|undefined|NaN|\[object Object\])/;

// Surfaces in row order. A surface runs only when its URL argument is given (genapp is always required).
export const SURFACES = [
  { row: 'R03', key: 'dash', name: 'dashboard' },
  { row: 'R04', key: 'genie', name: 'Genie space' },
  { row: 'R05', key: 'alert', name: 'alert' },
  { row: 'R06', key: 'genapp', name: 'generated App' },
];
export const surfacesOf = (a) => SURFACES.filter((x) => typeof a[x.key] === 'string' && a[x.key]);

// Pure decisions on a DOM snapshot { text, widgets:[{text,chart}], tables:[{rows}], sampleBtns, scrollOk, clickable, listItems }. Each returns the list of failures.
const badText = (t) => { const m = BAD.exec(t || ''); return m ? [`visual defect text "${m[0]}" on the page`] : []; };
export function decide(key, snap) {
  const f = [...badText(snap.text)];
  const add = (cond, why) => { if (!cond) f.push(why); };
  if (key === 'dash') {
    add(snap.widgets.some((w) => w.chart || (w.text || '').trim().length > 0), 'the dashboard shows no non-empty widget');
  } else if (key === 'genie') {
    add(snap.sampleBtns > 0, 'the Genie space lists no sample question');
    add(snap.tables.some((t) => t.rows > 0), 'Genie answered no sample question with a result table');
  } else if (key === 'alert') {
    add(/\bselect\b[\s\S]{3,}\bfrom\b/i.test(snap.text), 'the alert page shows no query');
    add(/(schedule|cron|every\s+\d*\s*(minute|hour|day|week)|daily|hourly|weekly)/i.test(snap.text), 'the alert page shows no schedule');
  } else if (key === 'genapp') {
    add((snap.text || '').trim().length > 100, 'generated App page is (nearly) empty');
    add(snap.listItems > 3, 'no records, list or chart: the App shows no data');
    add(snap.scrollOk, 'sideways scroll');
    add(snap.clickable > 0, 'nothing to click');
  }
  return f;
}

// Read the page into a snapshot. Genie: click the first sample question and wait for a result table.
export async function snapshot(page, key) {
  if (key === 'genie') {
    const sample = page.locator('[data-testid*="sample" i] button, [class*="sample" i] button, [aria-label*="sample" i]').first();
    if (await sample.count()) { await sample.click().catch(() => {}); await page.locator('table tr').nth(1).waitFor({ state: 'visible', timeout: 90000 }).catch(() => {}); }
  }
  return page.evaluate(() => ({
    text: document.body.innerText || '',
    widgets: [...document.querySelectorAll('[data-testid*="widget" i], [class*="widget" i], [class*="visualization" i], [class*="counter" i]')].map((e) => ({ text: e.innerText || '', chart: !!e.querySelector('canvas, svg, table') })),
    tables: [...document.querySelectorAll('table')].map((t) => ({ rows: Math.max(0, t.querySelectorAll('tr').length - 1) })),
    sampleBtns: document.querySelectorAll('[data-testid*="sample" i] button, [class*="sample" i] button, [aria-label*="sample" i]').length,
    scrollOk: document.documentElement.scrollWidth <= window.innerWidth + 1,
    clickable: document.querySelectorAll('button, a[href], [role=button], [role=link]').length,
    listItems: document.querySelectorAll('table tr, [role=row], [role=listitem], li, canvas, svg').length,
  }));
}

export const spec = {
  id: 'REQ-634', title: 'Generated App, dashboard, Genie and alert load with data, no defect', needs: ['genapp'],
  route: () => '/#/home',
  async steps(page, a) { await page.goto(a.genapp, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(6000); },
  async expect(page, a) {
    const c = checks();
    const vp = page.viewportSize();
    const fast = !!process.env.WALK_VISIBLE_MS; // dry-run fixtures are static: no render wait
    // The generated App is already open (steps); the other surfaces are opened here in turn.
    for (const s of [...surfacesOf(a)].sort((x) => (x.key === 'genapp' ? -1 : 0))) {
      if (s.key !== 'genapp') {
        await page.goto(a[s.key], { waitUntil: 'domcontentloaded', timeout: 60000 });
        if (!fast) { await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(8000); }
      }
      const snap = await snapshot(page, s.key);
      if (a.out) await page.screenshot({ path: `${a.out}/shots/${s.row}_${vp.width}x${vp.height}.png` }).catch(() => {});
      for (const why of decide(s.key, snap)) c.ok(false, `${s.row} ${s.name}: ${why}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
