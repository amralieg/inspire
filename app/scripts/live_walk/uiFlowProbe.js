// ui-flow-review DOM probe, in-repo (PROBE-AMR-1/2, Amr D-AMR-12 Q1). Run with page.evaluate(fs.readFileSync(<this file>, 'utf8')); returns a JSON STRING of
// { hiddenChoices[], plainChoices[], smallTargets[], lowContrast[], primaries (number), wrapped[], duplicates[], unnamed[], longLists[], hiddenUnderFooter[], dialog/footer/action rects }. Rules, each from the ledger and app/docs/testing/req608_ui_audit.md:
//  hiddenChoices  B5, REQ-608 ("0 hiddenChoices"): a select with 2-6 options "select(n): a | b", or a menu/combobox/listbox trigger "menu: <label>" (choices that live behind a click).
//  plainChoices   B5, REQ-608 ("0 plainChoices"): a radio/pressed group of 2-6 options whose cards lack an icon or are under 56 px tall (audit doc line 8).
//  smallTargets   I2, REQ-608 ("0 smallTargets"): a button/link/input/select hit area under 24x24 px, "<name> WxH" (audit doc line 9; Lane8 "24 px hit height").
//  lowContrast    I1, REQ-608 ("0 lowContrast"), REQ-609 header: visible text under 4.5:1 (3:1 large) with every translucent background layer composited over its ancestors (audit doc line 10).
//  primaries      D3, REQ-608 ("1 filled primary per view"): count of visible filled primary buttons (data-variant=primary, else an opaque saturated or dark (3:1 against white) fill).
//  unnamed        I4, REQ-608: a visible control with no aria-label, text, title, label or placeholder (outerHTML, 5 max).
//  longLists      REQ-608 Lane2: a leaf text with 6+ comma separated items, "n items: <text>".
//  footer/action/dialog  F1, REQ-608: rects of the footer (<footer>, else the block of the lowest right-most button), that button, and the dialog or body.
//  hiddenUnderFooter     F3, REQ-608: text/buttons that straddle the footer's top edge (cut by a sticky footer).
//  wrapped        E3, REQ-608 (audit doc line 14): a button/tab label on 2+ lines, or a short table cell on 3+ lines or taller than 3.2 line heights, "<text> (n lines)".
//  duplicates     C2/C3, REQ-608 ("no repeated heading or description"), REQ-609 (Lane6 header): the same heading/paragraph/summary text or the same control name twice, "Nx <text>".
(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const root = document.querySelector('[role=dialog]') || document.body;
  const norm = (t) => (t || '').trim().replace(/\s+/g, ' ');
  const nameOf = (el) => norm(el.getAttribute('aria-label') || el.innerText || el.title || (el.labels && el.labels[0] && el.labels[0].innerText) || el.placeholder);
  // Colours may be oklch/lab (Tailwind v4): paint each on a 1px canvas to read sRGB plus alpha.
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  // Background under an element: walk up to the first opaque layer, then blend the translucent layers over it (white page). null = gradient/image, not measurable.
  const under = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return null; const c = rgba(s.backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] === 1) break; }
    return layers.reverse().reduce((out, c) => out.map((v, i) => c[i] * c[3] + v * (1 - c[3])), [255, 255, 255]);
  };
  const hiddenChoices = [];
  for (const el of root.querySelectorAll('select')) { if (!vis(el)) continue; const n = el.options.length; if (n >= 2 && n <= 6) hiddenChoices.push(`select(${n}): ${[...el.options].map((o) => o.text).join(' | ').slice(0, 70)}`); }
  // Named allow list (REQ-608 D-C66-1): each popup control a decided test requires. Every entry names the control, its selector and the REQ test; a new unnamed menu still fails the rule.
  const POPUP_ALLOW = [
    { control: 'More menu', selector: '[data-more-menu] > button[aria-haspopup=menu]', req: 'REQ-510/545/632', ok: () => true },
    { control: 'Download menu', selector: '[data-run-download] > button[aria-haspopup=menu]', req: 'REQ-545/632', ok: () => true },
    { control: 'Currency list', selector: '[data-currency-select] [role=combobox]', req: 'REQ-781', ok: (el) => +el.getAttribute('data-option-count') > 100 },
  ];
  const allowedPopup = (el) => POPUP_ALLOW.some((a) => el.matches(a.selector) && a.ok(el));
  for (const el of root.querySelectorAll('[role=combobox], [aria-haspopup=listbox], [aria-haspopup=menu]')) if (vis(el) && el.tagName !== 'SELECT' && !allowedPopup(el)) hiddenChoices.push(`menu: ${(el.getAttribute('aria-label') || el.innerText || '').trim().slice(0, 50)}`);
  const opt = '[role=radio], input[type=radio], [aria-pressed]';
  const groups = new Set();
  for (const el of root.querySelectorAll(opt)) if (vis(el) && !el.closest('[role=tablist], nav')) groups.add(el.closest('[role=radiogroup], [role=tablist], fieldset') || el.parentElement);
  const plainChoices = [];
  for (const g of groups) {
    const opts = [...g.querySelectorAll(opt)].filter(vis);
    if (opts.length < 2 || opts.length > 6) continue;
    const box = (o) => o.closest('label') || o;
    const noIcon = opts.filter((o) => !box(o).querySelector('svg, img, [data-icon]')).length;
    const small = opts.filter((o) => box(o).getBoundingClientRect().height < 56).length;
    if (noIcon || small) plainChoices.push(`${opts.length} options, ${noIcon} without icon, ${small} under 56px tall: ${opts.map((o) => (box(o).innerText || o.getAttribute('aria-label') || '').trim().split('\n')[0]).join(' | ').slice(0, 70)}`);
  }
  const smallTargets = [];
  const unnamed = [];
  let primaries = 0;
  const primaryList = [];
  for (const el of root.querySelectorAll('button, a, input, select, [role=button], [role=checkbox]')) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (!nameOf(el)) unnamed.push(el.outerHTML.slice(0, 80));
    if (el.type !== 'checkbox' && el.type !== 'radio' && (r.width < 24 || r.height < 24)) smallTargets.push(`${nameOf(el).slice(0, 30) || '?'} ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute('role') === 'button') {
      const v = (el.getAttribute('data-variant') ?? el.getAttribute('data-tone')); const c = rgba(getComputedStyle(el).backgroundColor);
      if (v ? v === 'primary' : c[3] >= 0.9 && (Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3)) >= 60 || lum(c) <= 0.3)) { primaries++; primaryList.push(nameOf(el).slice(0, 20) + " :: " + (el.getAttribute("class") || "").slice(0, 110)); }
    }
  }
  const lowContrast = [];
  for (const el of root.querySelectorAll('p, span, label, td, th, a, button, li, h1, h2, h3, h4, summary')) {
    if (!vis(el) || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const s = getComputedStyle(el); const bg = under(el); const fg = rgba(s.color);
    if (!bg || fg[3] === 0) continue;
    const a = lum(fg.slice(0, 3).map((v, i) => v * fg[3] + bg[i] * (1 - fg[3]))); const b = lum(bg);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) lowContrast.push(`${ratio.toFixed(2)} ${norm(el.innerText).slice(0, 40)}`);
  }
  // Lines of an element's own text: distinct vertical positions of its text-node boxes (icons do not count).
  const lines = (el) => {
    const tops = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width > 0) tops.push(q.top); }
    tops.sort((x, y) => x - y);
    return tops.length ? 1 + tops.slice(1).filter((t, i) => t - tops[i] > 8).length : 0;
  };
  const wrapped = [];
  for (const el of root.querySelectorAll('button, [role=tab], [role=button], td, th, [role=cell]')) {
    if (!vis(el)) continue;
    const t = norm(el.innerText); const cell = /^(TD|TH)$/.test(el.tagName) || el.getAttribute('role') === 'cell';
    const n = lines(el);
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 20; const tall = cell && el.getBoundingClientRect().height > lh * 3.2;
    if (t && t.length < 80 && (n >= (cell ? 3 : 2) || tall)) wrapped.push(`${t.slice(0, 50)} (${n} lines${tall ? `, ${Math.round(el.getBoundingClientRect().height)}px tall` : ''})`);
  }
  const seen = new Map();
  for (const el of root.querySelectorAll('h1,h2,h3,h4,p,button,[role=button],summary')) {
    if (!vis(el)) continue;
    const t = el.tagName === 'BUTTON' || el.getAttribute('role') === 'button' ? nameOf(el) : norm(el.innerText);
    if (t.length >= 4) seen.set(t, (seen.get(t) || 0) + 1);
  }
  const duplicates = [...seen].filter(([, n]) => n > 1).map(([t, n]) => `${n}x ${t.slice(0, 80)}`);
  // The footer: the smallest block holding the lowest right-most button, or a <footer>.
  const lastBtn = [...root.querySelectorAll('button')].filter((b) => vis(b) && b.getBoundingClientRect().bottom <= innerHeight).sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom || b.getBoundingClientRect().right - a.getBoundingClientRect().right)[0];
  const footer = root.querySelector('footer') || (lastBtn && (lastBtn.closest('[class*="border-t"]') || lastBtn.parentElement));
  const rect = (el) => el && (({ top, left, width, height }) => ({ top: Math.round(top), left: Math.round(left), width: Math.round(width), height: Math.round(height) }))(el.getBoundingClientRect());
  const hiddenUnderFooter = [];
  // Only a pinned (fixed or sticky) footer can sit over content; the lowest card of an ordinary page is not a footer (REQ-608 D2).
  const pinned = (el) => { for (let e = el; e && e !== document.documentElement; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) return true; return false; };
  if (footer && pinned(footer)) {
    const fr = footer.getBoundingClientRect(); const ft = fr.top;
    for (const el of root.querySelectorAll('p, li, button, label')) {
      if (!vis(el) || footer.contains(el)) continue;
      const r = el.getBoundingClientRect();
      // REQ-C65-005: only an element that shares columns with the footer can sit under it (a sticky side rail is not a footer for the main column).
      if (r.top < ft && r.bottom > ft + 2 && r.left < fr.right && r.right > fr.left) hiddenUnderFooter.push(norm(el.innerText).slice(0, 50));
    }
  }
  const longLists = [...root.querySelectorAll('p, div, span')].filter((el) => vis(el) && el.children.length === 0 && (el.innerText.match(/,/g) || []).length >= 5).map((el) => `${(el.innerText.match(/,/g) || []).length + 1} items: ${el.innerText.slice(0, 60)}`);
  return JSON.stringify({ hiddenChoices, plainChoices, smallTargets, lowContrast: lowContrast.slice(0, 10), primaries, primaryList, buttonList: [...root.querySelectorAll('button')].filter(vis).map((b) => nameOf(b).slice(0, 24) + '/' + (b.getAttribute('data-variant') || '-')).slice(0, 40), wrapped, duplicates, unnamed: unnamed.slice(0, 5), longLists, hiddenUnderFooter, dialog: rect(root), footer: rect(footer), action: rect(lastBtn) });
})();
