// ui-flow-review DOM probe. Run with page.evaluate(fs.readFileSync(probe.js, 'utf8')) on each screen; returns a JSON report.
// Rules: C2/C3 duplicates, D3 primary count, E3 wrapped short cells, F1 footer position, F3 hidden under sticky footer, I1 contrast, I2 targets, I4 names.
(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const root = document.querySelector('[role=dialog]') || document.body;
  // The footer: the smallest block holding the right-most primary action (Next/Start/Save), or a <footer>.
  const lastBtn = [...root.querySelectorAll('button')].filter((b) => vis(b) && b.getBoundingClientRect().bottom <= innerHeight).sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom || b.getBoundingClientRect().right - a.getBoundingClientRect().right)[0];
  const footer = root.querySelector('footer') || (lastBtn && (lastBtn.closest('[class*="border-t"]') || lastBtn.parentElement));
  const rect = (el) => el && (({ top, left, width, height }) => ({ top: Math.round(top), left: Math.round(left), width: Math.round(width), height: Math.round(height) }))(el.getBoundingClientRect());
  const texts = new Map();
  for (const el of root.querySelectorAll('h1,h2,h3,h4,p,button,summary')) {
    if (!vis(el)) continue;
    const t = el.innerText.trim().replace(/\s+/g, ' ');
    if (t.length < 4) continue;
    texts.set(t, (texts.get(t) || 0) + 1);
  }
  const duplicates = [...texts].filter(([, n]) => n > 1).map(([t, n]) => `${n}x ${t.slice(0, 80)}`);
  // Colours may be oklch/lab (Tailwind v4): paint them on a 1px canvas to read sRGB.
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#fff'; cv.fillRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3).join(','); };
  const lum = (c) => { const m = rgb(c).match(/\d+/g); if (!m) return 1; const [r, g, b] = m.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; } return 'rgb(255,255,255)'; };
  const lowContrast = [];
  const smallTargets = [];
  const unnamed = [];
  const primaries = [];
  for (const el of root.querySelectorAll('button, a, input, select, [role=button], [role=checkbox]')) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    const name = el.getAttribute('aria-label') || el.innerText?.trim() || el.title || (el.labels && el.labels[0]?.innerText) || el.placeholder;
    if (!name) unnamed.push(el.outerHTML.slice(0, 80));
    if (el.type !== 'checkbox' && el.type !== 'radio' && (r.width < 24 || r.height < 24)) smallTargets.push(`${(name || '?').slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    const s = getComputedStyle(el);
    if (el.tagName === 'BUTTON' && !/^25[0-5],25[0-5],25[0-5]$|^24[0-9],24[0-9],24[0-9]$/.test(rgb(s.backgroundColor))) primaries.push((name || '').slice(0, 40));
  }
  for (const el of root.querySelectorAll('p, span, label, td, th, a, button, li, h1, h2, h3, h4')) {
    if (!vis(el) || !el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const s = getComputedStyle(el);
    const [a, b] = [lum(s.color), lum(bgOf(el))];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) lowContrast.push(`${ratio.toFixed(2)} ${el.innerText.trim().slice(0, 40)}`);
  }
  const wrapped = [];
  for (const el of root.querySelectorAll('td, th, [role=cell]')) {
    if (!vis(el)) continue;
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 20;
    const t = el.innerText.trim();
    if (t && t.length < 80 && el.getBoundingClientRect().height > lh * 3.2) wrapped.push(t.slice(0, 50));
  }
  const hidden = [];
  if (footer) {
    const ft = footer.getBoundingClientRect().top;
    for (const el of root.querySelectorAll('p, li, button, label')) {
      if (!vis(el) || footer.contains(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.top < ft && r.bottom > ft + 2) hidden.push(el.innerText.trim().slice(0, 50));
    }
  }
  const longLists = [...root.querySelectorAll('p, div, span')].filter((el) => vis(el) && el.children.length === 0 && (el.innerText.match(/,/g) || []).length >= 5).map((el) => `${(el.innerText.match(/,/g) || []).length + 1} items: ${el.innerText.slice(0, 60)}`);
  // B5: 2-6 options hidden in a select/menu, or shown as a plain list without icons.
  const hiddenChoices = [];
  for (const el of root.querySelectorAll('select')) { if (!vis(el)) continue; const n = el.options.length; if (n >= 2 && n <= 6) hiddenChoices.push(`select(${n}): ${[...el.options].map((o) => o.text).join(' | ').slice(0, 70)}`); }
  for (const el of root.querySelectorAll('[role=combobox], [aria-haspopup=listbox], [aria-haspopup=menu]')) if (vis(el) && el.tagName !== 'SELECT') hiddenChoices.push(`menu: ${(el.getAttribute('aria-label') || el.innerText || '').trim().slice(0, 50)}`);
  const groups = new Set();
  for (const el of root.querySelectorAll('[role=radio], input[type=radio], [aria-pressed]')) if (vis(el) && !el.closest('[role=tablist], nav')) groups.add(el.closest('[role=radiogroup], [role=tablist], fieldset') || el.parentElement);
  const plainChoices = [];
  for (const g of groups) {
    const opts = [...g.querySelectorAll('[role=radio], input[type=radio], [aria-pressed]')].filter(vis);
    if (opts.length < 2 || opts.length > 6) continue;
    const box = (o) => o.closest('label') || o;
    const noIcon = opts.filter((o) => !box(o).querySelector('svg, img, [data-icon]')).length;
    const small = opts.filter((o) => box(o).getBoundingClientRect().height < 56).length;
    if (noIcon || small) plainChoices.push(`${opts.length} options, ${noIcon} without icon, ${small} under 56px tall: ${opts.map((o) => (box(o).innerText || o.getAttribute('aria-label') || '').trim().split('\n')[0]).join(' | ').slice(0, 70)}`);
  }
  return JSON.stringify({ hiddenChoices, plainChoices, dialog: rect(root), footer: rect(footer), action: rect(lastBtn), primaries, duplicates, longLists, wrapped, hiddenUnderFooter: hidden, lowContrast: lowContrast.slice(0, 10), smallTargets: smallTargets.slice(0, 10), unnamed: unnamed.slice(0, 5) });
})();
