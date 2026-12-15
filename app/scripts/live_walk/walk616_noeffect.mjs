// REQ-616 R03: per-click outcome for each control the generic walk rated NO-EFFECT. Each control is clicked on a fresh page; the row
// records what changed (hash, scroll, theme, dialogs, headings, page text, the control's own text/aria state, API requests), and whether it is a
// current-page marker (aria-current) or a real no-op. A no-op control that is not a current-page marker is a defect.
import { classifyNoop, isShownRefusal } from './walk616_classes.mjs';
import { pick, reach, FIRST_CARD, COLUMN_SELECT, FIRST_OPEN, NO_RUN_OPEN } from './walk616_openers.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const res = results(out, { walk: 'walk616_noeffect', viewport: VP });
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
{ const html = await (await (await openContext(browser, { viewport: VP, theme: 'light' })).context.request.get(`${APP}/`)).text();
  res.assets = [...new Set([...html.matchAll(/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g)].map((m) => m[0]))].sort();
  res.expectedAssets = a['build-assets'] ? String(a['build-assets']).split(',').sort() : null;
  res.assetsMatchBuild = res.expectedAssets ? res.expectedAssets.every((x) => res.assets.includes(x)) : null; res.save(); }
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
// REQ-616 R01 (fix616e): the 18 route NO-EFFECT controls and the UNCLICKABLE Open of the generic walk. --session SID gives #/build and #/review a run.
const SID = String(a.session || '');
const T_ROUTES = [
  ['L-HowPrivate', '#/launch', [], 'How go/inspire keeps your data private'], ['L-NoProfile', '#/launch', [], 'No profile'], ['L-StandardDiscovery', '#/launch', [], /^Standard Discovery/],
  ['L-PrivacyDetails', '#/launch', ['How go/inspire keeps your data private'], 'Privacy details'],
  ['G-Details', '#/generate-data', [], 'Details'], ['G-Input', '#/generate-data', [], { sel: 'input:not([type=hidden])' }],
  ['RUNS-Active', '#/runs', [], /^Active \(\d+\)/], ['RUNS-Open', '#/runs', [], FIRST_OPEN],
  ['RUN-05Run', '#/run', [], '05 Run'], ['RUN-ReadAgain', '#/run', [], 'Read the deployed use cases again'], ['RUN-UseCaseCard', '#/run', [], FIRST_CARD],
  ['RUN-Details', '#/run', [FIRST_CARD], 'Details'], ['RUN-HowGroups', '#/run', [FIRST_CARD], 'How groups work'], ['RUN-ColumnToLoad', '#/run', [FIRST_CARD], COLUMN_SELECT], ['RUN-LoadGroups', '#/run', [FIRST_CARD], 'Load groups'],
  ['BUILD-04Build', `#/build/${SID}`, [], '04 Build'], ['BUILD-MeetsBar', `#/build/${SID}`, [], /MEETS YOUR QUALITY BAR/],
  ['MON-NoRunOpen', '#/monitor', [], NO_RUN_OPEN], ['REVIEW-03Review', `#/review/${SID}`, [], '03 Review'],
];
// R02: the 7 controls under the About this value and Change panels that the c74 walk could not find.
const T_PANELS = [
  ['ABOUT-01Start', '#/start', ['About this value'], '01 Start'], ['ABOUT-Theme', '#/start', ['About this value'], THEME],
  ['ABOUT-Heading', '#/start', ['About this value'], 'About this value'], ['ABOUT-Change', '#/start', ['About this value'], 'Change'],
  ['CHANGE-01Start', '#/start', ['Change'], '01 Start'], ['CHANGE-Theme', '#/start', ['Change'], THEME], ['CHANGE-Change', '#/start', ['Change'], 'Change'],
];
const SETS = { routes: T_ROUTES, panels: T_PANELS };
if (a.set && SETS[a.set]) T.splice(0, T.length, ...SETS[a.set]);
const only = a.only ? String(a.only).split(',') : null;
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
    options: e.options ? e.options.length : 0, optionIndex: e.selectedIndex ?? -1, value: e.value ?? '',
    focused: d.activeElement === own, disabled: !!own.disabled || own.getAttribute('aria-disabled') === 'true',
  };
});
for (const [id, route, path, label] of T) {
  if (only && !only.includes(id)) continue;
  // A fresh page per row: a hash-only goto keeps the SPA mounted, so the run a previous row opened would answer inside this row's window.
  await page.goto('about:blank'); await page.waitForTimeout(500);
  const m = mark(log); reqs.length = 0;
  await page.goto(`${APP}/${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
  const { el, why } = await reach(page, path, label, settle);
  if (!el) { const v = why === 'no-data' ? 'NO-DATA' : 'NOT-FOUND'; res.rows.push({ id: `${VP}_${id}`, verdict: v, route, path: path.map(String), label: String(label.sel || label.name || label.text || label) }); await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {}); res.save(); console.log(id, v); continue; }
  const s0 = await snap(el); reqs.length = 0;
  const isSelect = s0.tag === 'select';
  let clickErr = ''; let diag = null;
  await (isSelect ? el.selectOption({ index: s0.optionIndex === 0 && s0.options > 1 ? 1 : 0 }) : el.click({ timeout: 8000 })).catch(async (e) => {
    clickErr = String(e.message).split('\n')[0].slice(0, 160);
    diag = await el.evaluate((n) => { const r = n.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { box: [r.x, r.y, r.width, r.height].map(Math.round), disabled: !!n.disabled || n.getAttribute('aria-disabled'), topAtPoint: t ? `${t.tagName.toLowerCase()}:${(t.getAttribute('aria-label') || t.innerText || '').trim().slice(0, 40)}` : null, label: (n.innerText || '').trim().slice(0, 30) }; }).catch(() => null);
  }); await settle(page, 4000);
  const el2 = (await pick(page, label)) || (typeof label === 'string' ? null : await pick(page, THEME)) || (await pick(page, THEME));
  const s1 = el2 ? await snap(el2) : { ...s0, gone: true };
  await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {});
  const kinds = [];
  if (s0.hash !== s1.hash) kinds.push('navigated'); if (s0.scroll !== s1.scroll || s0.main !== s1.main) kinds.push('scrolled');
  if (s0.theme !== s1.theme) kinds.push('theme-changed'); if (s0.dialogs !== s1.dialogs) kinds.push('dialog');
  if (s0.heads !== s1.heads) kinds.push('headings'); if (s0.textHash !== s1.textHash) kinds.push('page-text');
  if (s0.ownText !== s1.ownText || s0.ownLabel !== s1.ownLabel) kinds.push('control-label-flipped'); if (s0.ownAria !== s1.ownAria) kinds.push('aria-state');
  if (s0.value !== s1.value) kinds.push('value-changed');
  if (s1.gone) kinds.push('control-gone');
  if (reqs.length) kinds.push(`requests:${[...new Set(reqs)].join(';').slice(0, 120)}`);
  const noop = classifyNoop(s0); const d = since(log, m);
  const bodyText = await page.innerText('body').catch(() => ''); const refusal = isShownRefusal({ ...d, text: bodyText });
  const bad = refusal ? 0 : d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
  if (refusal) kinds.push('refusal-shown');
  const verdict = clickErr ? (diag && diag.disabled ? 'NOOP-DISABLED' : 'UNCLICKABLE') : bad ? 'FAIL' : kinds.length ? 'EFFECT' : noop === 'DEFECT' ? 'NOOP-DEFECT' : `NOOP-${noop}`;
  res.rows.push({ id: `${VP}_${id}`, verdict, route, path, label: String(label.sel || label.name || label.text || label), clickErr, diag, kinds, before: s0, after: s1, ...d }); res.save();
  console.log(id, verdict, kinds.join(',') || '-', s0.ownAria, s0.tag);
}
res.save(); await browser.close();
