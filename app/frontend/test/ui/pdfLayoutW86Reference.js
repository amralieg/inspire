// REQ-806 test reference: the page layout as it was before the REQ-806 redesign (one browser pass per page), kept so w86Pdf600.ui.test.mjs can check
// that the redesigned layout draws every page the same and faster. Loaded into the test page as text; not used by the App.
// C33 (REQ-560, D5): the page layout of a document PDF, read from the browser as drawing operations, so the PDF can hold the page as vectors
// (shapes and real text) instead of a picture of it. domLayout(document) returns async (svg) => { w, h, ops }: it mounts the XHTML of one agent PDF
// page (agentPdf.js pagesIn) in a hidden frame, lets the browser lay it out, and reads back
//   { t: 'rect', x, y, w, h, r, fill: {r,g,b,a}, stroke: { w, color } }   a box, its fill and its border
//   { t: 'text', x, y, size, text, bold, italic, serif, color, width, natural, spacing }   one line of text, y = baseline, width = the width the browser
//   gave it, natural = the width the PDF's standard font (Helvetica or Times) gives it
//   { t: 'image', x, y, w, h, svg }   a chart or logo, drawn by the caller (an <svg> or <img>, as an SVG string)
// This file has no imports so a test or script can also load it into any page as plain text. Gradients are drawn as their first colour; shadows,
// clipping and z-order are not read.
export function domLayout(doc = globalThis.document) {
  const PAGE_W = 794;
  const PAGE_H = 1123;
  const rgba = (css, mul = 1) => {
    const m = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+%?))?/.exec(css || '');
    if (!m) return null;
    const a = m[4] === undefined ? 1 : (m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
    return { r: Math.round(+m[1]), g: Math.round(+m[2]), b: Math.round(+m[3]), a: a * mul };
  };
  const px = (v) => parseFloat(v) || 0;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  // An attribute of an opening tag set to v (kept in its place, else added last), as setAttribute does before the tag is serialized.
  const setAttr = (tag, k, v) => {
    const at = new RegExp(`(\\s${k}=")[^"]*"`);
    return at.test(tag) ? tag.replace(at, (_, head) => `${head}${v}"`) : `${tag} ${k}="${v}"`;
  };
  // Perf (W86): the page's text before it is parsed, without what the frame does not need to lay out: the style sheet every page repeats (33 KB, three
  // quarters of the text; returned as css when it holds no markup) and each chart's drawing (a chart's box does not depend on what it draws, so the
  // frame lays out an empty <svg> with the chart's own attributes; the chart's text is returned in charts, in page order, for its picture).
  function cutPage(svg) {
    const fo = svg.indexOf('<foreignObject');
    let text = svg; let css = null;
    const s0 = svg.indexOf('<style>', fo); const s1 = s0 < 0 ? -1 : svg.indexOf('</style>', s0);
    if (s1 > 0 && /^<foreignObject[^>]*><div[^>]*>$/.test(svg.slice(fo, s0)) && !/[&<]/.test(svg.slice(s0 + 7, s1))) {
      css = svg.slice(s0 + 7, s1); text = svg.slice(0, s0 + 7) + svg.slice(s1);
    }
    const charts = []; let out = ''; let from = 0; let depth = 0; let start = 0;
    const tags = /<(\/?)svg\b[^>]*?(\/?)>/g; tags.lastIndex = fo;
    for (let m = tags.exec(text); m; m = tags.exec(text)) {
      if (m[1]) {
        if (depth === 0) break; // the page's own </svg>
        depth -= 1;
        if (depth === 0) { charts.push(text.slice(start, tags.lastIndex)); from = tags.lastIndex; }
      } else if (depth === 0) {
        start = m.index; out += text.slice(from, m.index) + (m[2] ? m[0] : `${m[0].slice(0, -1)}/>`);
        if (m[2]) { charts.push(m[0]); from = tags.lastIndex; } else depth = 1;
      } else if (!m[2]) depth += 1;
    }
    return { text: out + text.slice(from), css, charts };
  }

  // Perf (W86): one hidden frame for every page of a build (a frame per page cost a document, a window and a style engine each); layout.done() removes it.
  let frame = null; let frameStyle = null; let frameCss = '';
  let ctx = null; let curFont = ''; let fontMetrics = null; // Perf (W86): one canvas for the frame's text widths, not one per page
  async function layout(svg) {
    if (!frame || !frame.isConnected) {
      frame = doc.createElement('iframe');
      frame.style.cssText = `position:fixed;left:-20000px;top:0;width:${PAGE_W}px;height:${PAGE_H}px;border:0`;
      doc.body.appendChild(frame);
      const d0 = frame.contentDocument;
      d0.open(); d0.write('<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"></body></html>'); d0.close();
      frameStyle = d0.createElement('style'); d0.head.appendChild(frameStyle); frameCss = '';
      ctx = d0.createElement('canvas').getContext('2d'); curFont = ''; fontMetrics = new Map();
    }
    try {
      const fd = frame.contentDocument;
      fd.body.replaceChildren();
      const { text, css, charts } = cutPage(svg);
      const parsed = new DOMParser().parseFromString(text, 'image/svg+xml');
      const root = fd.importNode(parsed.getElementsByTagName('foreignObject')[0].firstElementChild, true);
      const chartOf = new Map([...root.getElementsByTagNameNS(SVG_NS, 'svg')].map((el, i) => [el, charts[i]]));
      // Perf (W86): every page carries the same style sheet; it is parsed once into the frame's head, and the page keeps an empty <style> so its child positions stay the same.
      const sheet = root.firstElementChild?.localName === 'style' ? root.firstElementChild : null;
      if (sheet) {
        const pageCss = css ?? sheet.textContent;
        if (pageCss !== frameCss) { frameCss = pageCss; frameStyle.textContent = frameCss; }
        sheet.textContent = '';
      }
      root.style.cssText += `;position:absolute;left:0;top:0;width:${PAGE_W}px;height:${PAGE_H}px;overflow:hidden`;
      fd.body.appendChild(root);
      const win = frame.contentWindow;
      const origin = root.getBoundingClientRect();
      const ops = [];
      // Perf (W86): setting a canvas font parses it each time, so it is set only when it changes, and the metrics of a font are read once.
      const setFont = (f) => { if (f !== curFont) { ctx.font = f; curFont = f; } };
      const opacityOf = new Map();
      const opacity = (el) => {
        if (!el) return 1;
        if (!opacityOf.has(el)) opacityOf.set(el, opacity(el.parentElement) * (parseFloat(win.getComputedStyle(el).opacity) || 0));
        return opacityOf.get(el);
      };
      const rel = (r) => ({ x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height });
      const inSvg = (el) => Boolean(el.ownerSVGElement) || el.closest('svg') !== null && el.localName !== 'svg';

      const box = (el) => {
        const cs = win.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return;
        // Perf (W86): most elements of a page only hold text or other boxes; one with no fill, no gradient and no border draws nothing, so it is skipped before its rectangle and borders are read.
        if (el.localName !== 'svg' && el.localName !== 'img' && cs.backgroundColor === 'rgba(0, 0, 0, 0)' && cs.backgroundImage === 'none' && cs.borderTopWidth === '0px' && cs.borderRightWidth === '0px' && cs.borderBottomWidth === '0px' && cs.borderLeftWidth === '0px') return;
        const r = rel(el.getBoundingClientRect());
        if (r.w < 0.5 || r.h < 0.5) return;
        const op = opacity(el);
        if (el.localName === 'svg' || el.localName === 'img') {
          // The picture is drawn on the colour behind it (the rasterizer paints white), so a chart on a card or an art on a dark page keeps its ground.
          let ground = 'rgb(255,255,255)';
          for (let up = el.parentElement; up; up = up.parentElement) {
            const c = rgba(win.getComputedStyle(up).backgroundColor);
            if (c && c.a > 0.99) { ground = `rgb(${c.r},${c.g},${c.b})`; break; }
            const g = win.getComputedStyle(up).backgroundImage;
            if (/gradient/.test(g)) { const f = rgba(g.slice(g.indexOf('('))); if (f) { ground = `rgb(${f.r},${f.g},${f.b})`; break; } }
          }
          const w = Math.max(1, Math.round(r.w)); const h = Math.max(1, Math.round(r.h));
          let inner;
          if (el.localName === 'img') {
            inner = `<image href="${el.getAttribute('src')}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
          } else {
            const chart = chartOf.get(el);
            const open = chart.match(/^<svg\b[^>]*?(?=\/?>)/)[0];
            let tag = open;
            if (!el.getAttribute('viewBox')) tag = setAttr(tag, 'viewBox', `0 0 ${px(el.getAttribute('width')) || r.w} ${px(el.getAttribute('height')) || r.h}`);
            inner = setAttr(setAttr(setAttr(tag, 'width', w), 'height', h), 'xmlns', SVG_NS) + chart.slice(open.length);
          }
          const svgText = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${ground}"/>${inner}</svg>`;
          ops.push({ t: 'image', ...r, svg: svgText });
          return;
        }
        let fill = rgba(cs.backgroundColor, op);
        if (!(fill && fill.a > 0) && /gradient/.test(cs.backgroundImage)) fill = rgba(cs.backgroundImage.slice(cs.backgroundImage.indexOf('(')), op);
        const radius = Math.min(px(cs.borderTopLeftRadius), r.w / 2, r.h / 2);
        const sides = ['Top', 'Right', 'Bottom', 'Left'].map((s) => ({ w: px(cs[`border${s}Width`]), style: cs[`border${s}Style`], color: rgba(cs[`border${s}Color`], op) }));
        const drawn = sides.map((s) => (s.w > 0 && s.style !== 'none' && s.color && s.color.a > 0 ? s : null));
        const same = drawn.every((s) => s && s.w === drawn[0].w && s.color.r === drawn[0].color.r && s.color.g === drawn[0].color.g && s.color.b === drawn[0].color.b);
        const hasFill = fill && fill.a > 0;
        if (hasFill || same) ops.push({ t: 'rect', ...r, r: radius, fill: hasFill ? fill : null, stroke: same ? { w: drawn[0].w, color: drawn[0].color } : null });
        if (!same) {
          const [t, rt, b, l] = drawn;
          if (t) ops.push({ t: 'rect', x: r.x, y: r.y, w: r.w, h: t.w, r: 0, fill: t.color, stroke: null });
          if (b) ops.push({ t: 'rect', x: r.x, y: r.y + r.h - b.w, w: r.w, h: b.w, r: 0, fill: b.color, stroke: null });
          if (l) ops.push({ t: 'rect', x: r.x, y: r.y, w: l.w, h: r.h, r: 0, fill: l.color, stroke: null });
          if (rt) ops.push({ t: 'rect', x: r.x + r.w - rt.w, y: r.y, w: rt.w, h: r.h, r: 0, fill: rt.color, stroke: null });
        }
      };

      const textOf = (node) => {
        const el = node.parentElement;
        const cs = win.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return;
        const op = opacity(el);
        const color = rgba(cs.color, op);
        if (!color || color.a <= 0) return;
        const words = [];
        const range = fd.createRange();
        // Perf (W86): a text that sits on one line is read with one range, not one range per word (about 300 words a page, each a forced layout read).
        const first = node.data.search(/\S/);
        if (first < 0) return;
        const lastEnd = node.data.search(/\s*$/);
        range.setStart(node, first); range.setEnd(node, lastEnd);
        const whole = [...range.getClientRects()].filter((q) => q.width > 0 && q.height > 0);
        if (whole.length === 1) words.push({ s: node.data.slice(first, lastEnd).replace(/\s+/g, ' '), r: whole[0] });
        else for (const m of node.data.matchAll(/\S+/g)) {
          range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
          const rects = [...range.getClientRects()].filter((q) => q.width > 0 && q.height > 0);
          if (rects.length <= 1) { if (rects[0]) words.push({ s: m[0], r: rects[0] }); continue; }
          // a word the browser broke across lines: read it one letter at a time
          for (let i = 0; i < m[0].length; i += 1) {
            range.setStart(node, m.index + i); range.setEnd(node, m.index + i + 1);
            const q = [...range.getClientRects()].find((x) => x.width > 0 && x.height > 0);
            if (q) words.push({ s: m[0][i], r: q, cont: i > 0 });
          }
        }
        const lines = [];
        for (const w of words) {
          const last = lines[lines.length - 1];
          if (last && Math.abs(w.r.top - last.top) < w.r.height * 0.5) { last.parts.push(w); last.right = Math.max(last.right, w.r.right); } else lines.push({ top: w.r.top, height: w.r.height, left: w.r.left, right: w.r.right, parts: [w] });
        }
        const css = Number.parseFloat(cs.fontSize) || 13;
        const bold = (parseInt(cs.fontWeight, 10) || 400) >= 600 || cs.fontWeight === 'bold';
        const italic = cs.fontStyle === 'italic' || cs.fontStyle === 'oblique';
        const serif = /^["']?(fraunces|georgia|times)/i.test(cs.fontFamily);
        const spacing = cs.letterSpacing === 'normal' ? 0 : px(cs.letterSpacing);
        const cssFont = `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}${css}px ${cs.fontFamily}`;
        let fm = fontMetrics.get(cssFont);
        if (!fm) { setFont(cssFont); const m0 = ctx.measureText('Hxg'); fm = { asc: m0.fontBoundingBoxAscent, desc: m0.fontBoundingBoxDescent }; fontMetrics.set(cssFont, fm); }
        const asc = fm.asc; const desc = fm.desc;
        for (const [li, ln] of lines.entries()) {
          let text = '';
          ln.parts.forEach((w, i) => { text += (i && !w.cont ? ' ' : '') + w.s; });
          if (lines[li + 1] && lines[li + 1].parts[0].cont) text += '-'; // a word the browser broke with a hyphen
          if (cs.textTransform === 'uppercase') text = text.toUpperCase(); else if (cs.textTransform === 'lowercase') text = text.toLowerCase();
          const size = css * (ln.height / (asc + desc));
          setFont(`${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}${size}px ${serif ? '"Times New Roman", Times, serif' : 'Arial, Helvetica, sans-serif'}`);
          const natural = ctx.measureText(text).width + spacing * text.length;
          ops.push({ t: 'text', x: ln.left - origin.left, y: ln.top - origin.top + asc * (size / css), size, text, bold, italic, serif, color, width: ln.right - ln.left, natural, spacing, rtl: cs.direction === 'rtl' });
        }
      };

      box(root);
      const walker = fd.createTreeWalker(root, 1 | 4);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (n.nodeType === 1) {
          if (['style', 'script', 'title', 'head'].includes(n.localName) || inSvg(n)) continue;
          box(n);
        } else if (n.nodeType === 3 && n.parentElement && !inSvg(n.parentElement) && !['style', 'script'].includes(n.parentElement.localName)) {
          textOf(n);
        }
      }
      // REQ-623: each link's boxes (one per line it wraps over), for the PDF's link annotations.
      const links = [...root.querySelectorAll('a[href]')].flatMap((a) => [...a.getClientRects()].map((r) => ({ ...rel(r), url: a.getAttribute('href') })));
      return { w: PAGE_W, h: PAGE_H, ops, links };
    } catch (e) {
      layout.done();
      throw e;
    }
  }
  layout.done = () => { frame?.remove(); frame = null; };
  return layout;
}
