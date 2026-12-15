// REQ-616 walk helpers that need no browser, so a dry-run test can check each selector rule (backend/test/walk616Selectors.test.js).
export const FIXTURE_PROFILE = 'Walk fixture profile';
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A saved-profile card is a button named "<profile name>" (LaunchPage.jsx profileCards, Bookmark icon), never role=option: the picker is a <select> only at 7+ profiles.
export const profileCardName = (name = FIXTURE_PROFILE) => new RegExp(`^${esc(name)}`);
// The buttons of the wizard that are not a profile card.
export const NOT_A_PROFILE_CARD = /^(close|no profile|try it on sample tables|cancel|next|back)$/i;
// The first profile card among the visible button texts, or ''.
export const firstProfileCard = (buttonTexts) => (buttonTexts || []).find((t) => t && !NOT_A_PROFILE_CARD.test(t)) || '';
// The body of the fixture POST, the same one the Start screen sends when a launch saves its settings.
export const fixtureProfileBody = (name = FIXTURE_PROFILE) => ({ name, business_name: 'Walk fixture business', spec: { params: { '00_business_name': 'Walk fixture business' } }, overwrite: true });
// noeffect control match: exact text, or the text ends with the label plus a short icon/count prefix; a RegExp tests the whole text.
export const labelMatches = (txt, label) => (typeof label === 'string' ? txt === label || (txt.endsWith(label) && txt.length <= label.length + 4) : label.test(txt));
// Tracks in-flight requests whose path starts with prefix, so a walk waits for the answer before its next click (a step change aborts the check in flight on purpose, StartWizard.jsx useRunCheck).
export function trackInflight(page, prefix = '/api/run/check') {
  const t = { n: 0 }; const own = (r) => { try { return new URL(r.url()).pathname.startsWith(prefix); } catch (e) { return false; } };
  page.on('request', (r) => { if (own(r)) t.n++; });
  const done = (r) => { if (own(r)) t.n = Math.max(0, t.n - 1); };
  page.on('requestfinished', done); page.on('requestfailed', done);
  return t;
}
// The wizard asks again 300 ms after a step is entered (debounce), so wait past that, then until nothing is in flight (max maxMs).
export async function awaitIdle(page, t, { debounceMs = 700, maxMs = 120000, stepMs = 500 } = {}) {
  await page.waitForTimeout(debounceMs);
  for (let w = 0; w < maxMs && t.n > 0; w += stepMs) await page.waitForTimeout(stepMs);
  return t.n === 0;
}
// The asset files the served page names, to compare with the build (read in the walk browser, never by curl with a token).
export const servedAssets = (page) => page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet][href]')].map((e) => (e.getAttribute('src') || e.getAttribute('href')).split('/').pop()).filter((n) => /^index-/.test(n)));
// A "Permission Required" modal (the signed-in walk user cannot read a catalog) can open on load and swallow every click behind it. Close it and say so in the row; never hide it.
export async function dismissBlockers(page) {
  const dlg = page.locator('[role=dialog],[aria-modal=true]').filter({ hasText: /Permission Required/i });
  if (!(await dlg.count())) return '';
  const text = (await dlg.first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 120);
  await dlg.first().getByRole('button', { name: /^(close|try again)$/i }).first().click({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(500);
  return text;
}

// A control that already shows the state it sets (the current page, the selected radio card, a pressed toggle) cannot change anything by a second click: not a defect.
export const isCurrentMarker = (ariaState) => /aria-current|aria-checked=true|aria-selected=true|aria-pressed=true/.test(ariaState || '');
// A hash-only goto to the page already open does not reload it, so a modal or panel opened by the row before survives into the next row. Leave the page first.
export async function freshPage(page, url) {
  await page.goto('about:blank');
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
}

// A control can exist in a clipped carousel or off-screen strip: a role query then returns it first, and the click scrolls the page sideways and times out. Only a control whose centre is inside the viewport width is one a person can press.
export const reachableX = (box, viewportWidth) => !!box && box.width > 2 && box.x + box.width / 2 >= 0 && box.x + box.width / 2 <= viewportWidth;
