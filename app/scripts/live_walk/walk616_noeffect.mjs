// REQ-616 R03: per-click outcome for each control the generic walk rated NO-EFFECT. Each control is clicked on a fresh page; the row
// records what changed (hash, scroll, theme, dialogs, headings, page text, the control's own text/aria state, API requests), and whether it is a
// current-page marker (aria-current) or a real no-op. A no-op control that is not a current-page marker is a defect.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const res = results(out, { walk: 'walk616_noeffect', viewport: VP });
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
const reqs = []; page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api')) reqs.push(`${r.method()} ${u.pathname}`); });
const THEME = /^Switch to (light|dark) mode$/i;
// [id, route, path of labels clicked first, control label (string or regexp)]
const T = [
  ['HOME-Agent', '#/home', [], 'Agent'], ['HOME-WhatYouGet', '#/home', [], 'What you get'], ['HOME-HowItWorks', '#/home', [], 'How it works'],
  ['HOME-GetStarted-01Start', '#/home', ['Get Started'], '01 Start'], ['HOME-GetStarted-Theme', '#/home', ['Get Started'], THEME],
  ['START-01Start', '#/start', [], '01 Start'], ['START-Theme', '#/start', [], THEME], ['START-Change', '#/start', [], 'Change'], ['START-Recent', '#/start', [], 'Recent'],
  ['REVIEW-03Review', '#/start', ['03 Review'], '03 Review'], ['REVIEW-Theme', '#/start', ['03 Review'], THEME],
  ['RUN-05Run', '#/start', ['05 Run'], '05 Run'], ['RUN-Theme', '#/start', ['05 Run'], THEME], ['RUN-ReadAgain', '#/start', ['05 Run'], 'Read the deployed use cases again'],
  ['VIEWALL-03Review', '#/start', ['View all runs'], '03 Review'], ['VIEWALL-Theme', '#/start', ['View all runs'], THEME],
  ['VALUE-01Start', '#/start', ['Value across all runs'], '01 Start'], ['VALUE-Theme', '#/start', ['Value across all runs'], THEME],
  ['VALUE-Heading', '#/start', ['Value across all runs'], 'Value across all runs'], ['VALUE-Change', '#/start', ['Value across all runs'], 'Change'],
  ['WIZ-NoProfile', '#/start', ['Start New Discovery'], 'No profile'],
  ['ABOUT-01Start', '#/start', ['About this value'], '01 Start'], ['ABOUT-Theme', '#/start', ['About this value'], THEME],
  ['ABOUT-Heading', '#/start', ['About this value'], 'About this value'], ['ABOUT-Change', '#/start', ['About this value'], 'Change'],
  ['CHANGE-01Start', '#/start', ['Change'], '01 Start'], ['CHANGE-Theme', '#/start', ['Change'], THEME], ['CHANGE-Change', '#/start', ['Change'], 'Change'],
];
// REQ-616: a control whose label is also the last path label is clicked ONCE (the path click). A second click on a toggle (About this value pins the
// tooltip on the first click, unpins on the second) is not a defect test; the single click must open the tooltip (aria-expanded=true, role=tooltip visible).
const ONCE = new Set(['ABOUT-Heading']);
const only = a.only ? String(a.only).split(',') : null;
const SEL = 'button, a[href], [role=tab], [role=button], summary';
const pick = async (label) => {
  const all = page.locator(SEL); const n = await all.count(); const hits = [];
  for (let i = 0; i < n; i++) {
    const el = all.nth(i);
    const [txt, vis] = await el.evaluate((e) => { const r = e.getBoundingClientRect(); return [(e.getAttribute('aria-label') || e.innerText || e.title || '').trim().replace(/\s+/g, ' '), r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden']; }).catch(() => ['', false]);
    if (!vis) continue;
    if (typeof label === 'string' ? txt === label || txt.replace(/\s+/g, ' ').endsWith(label) && txt.length <= label.length + 4 : label.test(txt)) hits.push(el);
  }
  return hits.length ? hits[0] : null;
};
const snap = (el) => el.evaluate((e) => {
  const d = document; const own = e.closest('button,a,[role=button],[role=tab],summary') || e;
  let h = 0; const t = d.body.innerText; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
  return {
    hash: location.hash, scroll: Math.round(window.scrollY), main: Math.round((d.querySelector('main') || d.body).scrollTop || 0),
    theme: [d.documentElement.className, d.documentElement.getAttribute('data-theme'), (localStorage.getItem('inspire_theme') || '')].join('|'),
    dialogs: d.querySelectorAll('[role=dialog],[aria-modal=true],dialog[open]').length, textHash: h, textLen: t.length,
    heads: [...d.querySelectorAll('h1,h2,h3')].map((x) => x.innerText.trim().slice(0, 30)).join('|'),
    ownText: (own.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 50), ownLabel: own.getAttribute('aria-label') || '',
    ownAria: ['aria-expanded', 'aria-pressed', 'aria-checked', 'aria-selected', 'aria-current'].map((k) => own.getAttribute(k) && `${k}=${own.getAttribute(k)}`).filter(Boolean).join(','),
    tag: own.tagName.toLowerCase(), href: own.getAttribute('href') || '', cursor: getComputedStyle(own).cursor,
    focused: d.activeElement === own,
  };
});
for (const [id, route, path, label] of T) {
  if (only && !only.includes(id)) continue;
  const m = mark(log); reqs.length = 0;
  await page.goto(`${APP}/${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
  let ok = true; const once = ONCE.has(id); const walk = once ? path.slice(0, -1) : path;
  for (const p of walk) { const el = await pick(p); if (!el) { ok = false; break; } await el.click({ timeout: 8000 }).catch(() => { ok = false; }); await settle(page, 1200); }
  const el = ok ? await pick(label) : null;
  if (!el) { res.rows.push({ id: `${VP}_${id}`, verdict: 'NOT-FOUND', route, path, label: String(label) }); res.save(); console.log(id, 'NOT-FOUND'); continue; }
  const s0 = await snap(el); reqs.length = 0;
  await el.click({ timeout: 8000 }).catch(() => {}); await settle(page, 1200);
  if (once) {
    const tip = await page.evaluate(() => [...document.querySelectorAll('[data-value-info]')].map((w) => { const b = w.querySelector('button'); const t = w.querySelector('[role=tooltip]'); const r = t && t.getBoundingClientRect(); return { expanded: b && b.getAttribute('aria-expanded'), tipVisible: !!t && !t.hidden && r.width > 2 && r.height > 2, tipText: t ? t.innerText.trim().slice(0, 80) : '' }; }));
    const open = tip.find((x) => x.expanded === 'true' && x.tipVisible && x.tipText);
    await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {});
    const d1 = since(log, m); const bad1 = d1.consoleErrors.length + d1.pageErrors.length + d1.badResponses.length + d1.failedRequests.length;
    res.rows.push({ id: `${VP}_${id}`, verdict: bad1 ? 'FAIL' : open ? 'EFFECT' : 'NOOP-DEFECT', route, path, label: String(label), kinds: open ? ['tooltip-open'] : [], tip, hash: s0.hash, ...d1 }); res.save();
    console.log(id, bad1 ? 'FAIL' : open ? 'EFFECT' : 'NOOP-DEFECT', JSON.stringify(open || tip.slice(0, 1))); continue;
  }
  const el2 = (await pick(label)) || (typeof label === 'string' ? null : await pick(THEME)) || (await pick(THEME));
  const s1 = el2 ? await snap(el2) : { ...s0, gone: true };
  await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {});
  const kinds = [];
  if (s0.hash !== s1.hash) kinds.push('navigated'); if (s0.scroll !== s1.scroll || s0.main !== s1.main) kinds.push('scrolled');
  if (s0.theme !== s1.theme) kinds.push('theme-changed'); if (s0.dialogs !== s1.dialogs) kinds.push('dialog');
  if (s0.heads !== s1.heads) kinds.push('headings'); if (s0.textHash !== s1.textHash) kinds.push('page-text');
  if (s0.ownText !== s1.ownText || s0.ownLabel !== s1.ownLabel) kinds.push('control-label-flipped'); if (s0.ownAria !== s1.ownAria) kinds.push('aria-state');
  if (s1.gone) kinds.push('control-gone');
  if (reqs.length) kinds.push(`requests:${[...new Set(reqs)].join(';').slice(0, 120)}`);
  const current = /aria-current/.test(s0.ownAria); const d = since(log, m);
  const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
  const verdict = bad ? 'FAIL' : kinds.length ? 'EFFECT' : current ? 'NOOP-CURRENT-PAGE' : 'NOOP-DEFECT';
  res.rows.push({ id: `${VP}_${id}`, verdict, route, path, label: String(label), kinds, before: s0, after: s1, ...d }); res.save();
  console.log(id, verdict, kinds.join(',') || '-', s0.ownAria, s0.tag);
}
res.save(); await browser.close();
