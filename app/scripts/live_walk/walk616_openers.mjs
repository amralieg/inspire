// REQ-616 (fix616g): data-independent openers for the 26-control walk. A row names WHAT a user reaches (the first use case card, the first Open
// of the Runs list, the column picker, an info button), never a name the App's data happens to hold. Pure: it takes the page, so a fixture page tests it.
export const SEL = 'button, a[href], [role=tab], [role=button], summary';
export const CARDS = 'nav[aria-label="Deployed use cases"] li button';
export const FIRST_CARD = { sel: CARDS, data: true, ready: CARDS };
export const COLUMN_SELECT = { sel: 'select[aria-label="Column to load groups for"]', each: CARDS, data: true, ready: CARDS };
export const FIRST_OPEN = { name: 'Open', data: true, ready: 'button:text-is("Open")' };
export const NO_RUN_OPEN = { text: /^No run open/ };
// A control the page lists twice (an info icon per card) is reached at the first copy a user can click.
const actionable = (el) => el.click({ trial: true, timeout: 1500 }).then(() => true, () => false);
const visible = (page, sel) => page.locator(sel).filter({ visible: true });
const nameOf = (label) => (label && typeof label === 'object' && !(label instanceof RegExp) ? label.name : label);
export async function pick(page, label) {
  if (label && label.sel) { const l = visible(page, label.sel); return (await l.count()) ? l.first() : null; }
  if (label && label.text) { const l = page.getByText(label.text).filter({ visible: true }); return (await l.count()) ? l.first() : null; }
  const want = nameOf(label);
  const all = page.locator(SEL); const n = await all.count(); const hits = [];
  for (let i = 0; i < n; i++) {
    const el = all.nth(i);
    const [txt, vis] = await el.evaluate((e) => { const r = e.getBoundingClientRect(); return [(e.getAttribute('aria-label') || e.innerText || e.title || '').trim().replace(/\s+/g, ' '), r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden']; }).catch(() => ['', false]);
    if (!vis) continue;
    if (typeof want === 'string' ? txt === want || txt.endsWith(want) && txt.length <= want.length + 4 : want.test(txt)) hits.push(el);
  }
  for (const el of hits) if (await actionable(el)) return el;
  if (hits.length) return hits[0];
  // Fallback by accessible name (role locators see names the innerText match above misses, e.g. an icon inside the control).
  const by = page.getByRole('button', typeof want === 'string' ? { name: want, exact: true } : { name: want }).filter({ visible: true });
  return (await by.count()) ? by.first() : null;
}
// Reach a row's control the way a user does: wait for the page's list when the control depends on it, click the path, then, when the control
// sits in a use case the user must open first, open each use case in turn until it shows. why: '' found | 'opener-missing' (a table fault) | 'no-data' (the App holds none).
export async function reach(page, path, label, settle) {
  const base = label && typeof label === 'object' && !(label instanceof RegExp) ? label : {};
  if (base.ready) await page.waitForSelector(base.ready, { state: 'visible', timeout: 12000 }).catch(() => {});
  for (const p of path) {
    const el = await pick(page, p);
    if (!el) return { el: null, why: p && p.data ? 'no-data' : 'opener-missing' };
    await el.click({ timeout: 8000 }).catch(() => {}); await settle(page, 1200);
  }
  let el = await pick(page, label);
  if (!el && base.each) {
    const cards = visible(page, base.each); const n = await cards.count();
    for (let i = 0; i < n && !el; i++) { await cards.nth(i).click({ timeout: 8000 }).catch(() => {}); await settle(page, 1200); el = await pick(page, label); }
  }
  return { el, why: el ? '' : base.data ? 'no-data' : 'opener-missing' };
}
