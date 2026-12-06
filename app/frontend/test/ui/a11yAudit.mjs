// REQ-806 item 13 (AX-1..AX-3): focused DOM accessibility checks, run in the page. axe-core is not a dependency, so these are the checks
// that matter most: names, dialog semantics, alt text, labels, tabindex, Tab reach and text contrast (WCAG AA).

// Returns { unnamed, noAlt, unlabelled, positiveTabindex, badDialogs, lowContrast } for the elements inside `scope` (a CSS selector, default the page).
export async function scan(page, scope = 'body') {
  return page.evaluate((scopeSel) => {
    const root = document.querySelector(scopeSel) || document.body;
    const shown = (el) => {
      if (!(el instanceof HTMLElement || el instanceof SVGElement)) return false;
      for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (s.display === 'none' || s.visibility === 'hidden' || n.getAttribute('aria-hidden') === 'true' || n.hasAttribute('inert')) return false;
      }
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const idText = (el, attr) => (el.getAttribute(attr) || '').split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ').trim();
    const nameOf = (el) => {
      const direct = (el.getAttribute('aria-label') || '').trim() || idText(el, 'aria-labelledby');
      if (direct) return direct;
      if (el.labels && [...el.labels].some((l) => l.textContent.trim())) return 'label';
      if (el.closest('label')?.textContent.trim()) return 'label';
      const text = (el.textContent || '').trim();
      if (text) return text;
      if ([...el.querySelectorAll('img[alt]')].some((i) => i.alt.trim()) || [...el.querySelectorAll('svg[aria-label], svg title')].length) return 'inner';
      if (el.getAttribute('title')?.trim()) return el.getAttribute('title');
      if (el.tagName === 'INPUT' && ['submit', 'button', 'reset'].includes(el.type) && el.value) return el.value;
      return '';
    };
    const describe = (el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${[...el.classList].slice(0, 3).map((c) => `.${c}`).join('')} "${(el.textContent || '').trim().slice(0, 40)}"`;
    const out = { unnamed: [], noAlt: [], unlabelled: [], positiveTabindex: [], badDialogs: [], lowContrast: [] };
    const INTERACTIVE = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=checkbox], [role=radio], [role=switch], [role=tab], [role=menuitem], [role=option], [role=combobox], [role=slider], [role=textbox]';
    for (const el of root.querySelectorAll(INTERACTIVE)) {
      if (!shown(el)) continue;
      if (!nameOf(el)) out.unnamed.push(describe(el));
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName) && !['submit', 'button', 'reset', 'image'].includes(el.type) && !nameOf(el) && !el.getAttribute('placeholder')) out.unlabelled.push(describe(el));
    }
    for (const img of root.querySelectorAll('img')) if (shown(img) && !img.hasAttribute('alt') && img.getAttribute('role') !== 'presentation') out.noAlt.push(describe(img));
    for (const el of root.querySelectorAll('[tabindex]')) if (Number(el.getAttribute('tabindex')) > 0) out.positiveTabindex.push(describe(el));
    for (const d of document.querySelectorAll('[role=dialog], [role=alertdialog], dialog[open]')) {
      if (!shown(d)) continue;
      const bad = [];
      if (!d.getAttribute('aria-modal') && d.getAttribute('data-nonmodal') === null) bad.push('aria-modal');
      if (!nameOf(d) || nameOf(d) === (d.textContent || '').trim()) bad.push('label');
      if (bad.length) out.badDialogs.push(`${describe(d)} lacks ${bad.join(', ')}`);
    }
    // Contrast: the text colour against the first opaque ancestor background (composited); gradients and images are skipped, not guessed.
    const cv = document.createElement('canvas'); cv.width = cv.height = 1;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255]; };
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const over = (top, bottom) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a)).concat(1); };
    const backdrop = (el) => {
      const layers = [];
      for (let n = el; n; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (s.backgroundImage !== 'none') return null;
        const c = rgba(s.backgroundColor);
        if (c[3] > 0) { layers.push(c); if (c[3] === 1) break; }
      }
      let acc = [255, 255, 255, 1];
      for (const c of layers.reverse()) acc = over(c, acc);
      return acc;
    };
    const seen = new Set();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (!t.nodeValue.trim()) continue;
      const el = t.parentElement;
      if (!el || seen.has(el) || !shown(el) || el.closest('[disabled], [aria-disabled=true]') || ['SCRIPT', 'STYLE'].includes(el.tagName)) continue;
      seen.add(el);
      const s = getComputedStyle(el);
      if (s.webkitTextFillColor && s.backgroundClip === 'text') continue;
      const bg = backdrop(el);
      if (!bg) continue;
      const fg = over([...rgba(s.color).slice(0, 3), rgba(s.color)[3] * (Number(s.opacity) || 1)], bg);
      const [l1, l2] = [lum(fg), lum(bg)].sort((a, b) => b - a);
      const ratio = (l1 + 0.05) / (l2 + 0.05);
      const px = parseFloat(s.fontSize); const bold = Number(s.fontWeight) >= 700;
      const need = px >= 24 || (px >= 18.66 && bold) ? 3 : 4.5;
      if (ratio < need) out.lowContrast.push(`${describe(el)} ${ratio.toFixed(2)} < ${need}`);
    }
    return out;
  }, scope);
}

export const problems = (found) => Object.entries(found).flatMap(([k, v]) => v.map((x) => `${k}: ${x}`));

// AX-2: Tab from the start of `scope` reaches every visible, tabbable control and never leaves a dialog that is modal.
// The tabbable list is re-read at each step and compared by DOM order, so a control React re-renders still counts as the same stop.
function tabbableState(sel) {
  const root = document.querySelector(sel) || document.body;
  const shown = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !el.closest('[inert], [aria-hidden=true]'); };
  const groupHasChecked = (el) => el.type === 'radio' && !el.checked && el.name && document.querySelector(`input[type=radio][name="${el.name}"]:checked`);
  const items = [...root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]')]
    .filter((el) => el.tabIndex >= 0 && shown(el) && !groupHasChecked(el));
  const a = document.activeElement;
  return { names: items.map((el) => `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40)}"`), at: items.indexOf(a), inside: !!a && root.contains(a) };
}

export async function tabReach(page, scope, { limit = 200 } = {}) {
  const wanted = (await page.evaluate(tabbableState, scope)).names;
  const reached = new Set();
  for (let i = 0; i < Math.min(limit, wanted.length + 5); i += 1) {
    await page.keyboard.press('Tab');
    const now = await page.evaluate(tabbableState, scope);
    if (now.at >= 0) reached.add(now.at);
    if (!now.inside && scope !== 'body') return { wanted, reached, escaped: true, missed: [] };
  }
  return { wanted, reached, escaped: false, missed: wanted.filter((_, i) => !reached.has(i)) };
}

// AX-2: a modal dialog closes on Escape and hands focus back to the control that opened it, or to the card/row that holds it (`holder`, a selector).
export async function escapeReturnsFocus(page, opener, dialog, holder = null) {
  await opener.focus();
  await opener.click();
  await dialog.waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached', timeout: 10000 });
  return opener.evaluate((el, sel) => { const a = document.activeElement; return a === el || (!!sel && a === el.closest(sel)); }, holder);
}
