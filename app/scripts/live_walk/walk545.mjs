// REQ-545: the built use case header on the Implement page: the score box (no value box), one left-aligned action row (Open App, Vibe, Uninstall, last action) under the name and the meta row, above the value line.
// Usage: [--demo <showcase id>] (default kinds-retail) [--uc <use case id>], or --session <run id> --uc <use case id of a built MVP>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-545', title: 'Implement header: score box, one action row under the name', needs: [],
  route: (a) => (a.session ? `/#/build/${a.session}${a.uc ? `/${a.uc}` : ''}` : `/#/demo/${a.demo || 'kinds-retail'}/build${a.uc ? `/${a.uc}` : ''}`),
  async steps(page) {
    await page.locator('header[data-pinned-name]').first().waitFor({ state: 'visible', timeout: 90000 }).catch(() => {});
    this.f = await page.evaluate(() => {
      const header = document.querySelector('header[data-pinned-name]');
      if (!header) return { noHeader: true, body: document.body.innerText.slice(0, 300) };
      const box = (el) => { const r = el?.getBoundingClientRect(); return r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null; };
      const byText = (re) => [...header.querySelectorAll('button')].find((b) => re.test(b.textContent.trim()));
      const score = header.querySelector('[data-score-box] [data-stat-value]');
      return {
        scoreBoxes: header.querySelectorAll('[data-score-box]').length, scoreText: score ? score.textContent : null,
        valueBoxes: header.querySelectorAll('[data-value-box]').length,
        h2: box(header.querySelector('h2')), meta: box(header.querySelector('[data-use-case-meta]')), open: box(header.querySelector('[data-open-app],[data-demo-open-mvp]')),
        vibe: box(header.querySelector('[data-vibe-features]')), uninstall: box(byText(/Uninstall this use case/)), more: box(byText(/^Use case details/)),
        value: box(header.querySelector('[data-value-estimate]')),
        buttons: [...header.querySelectorAll('button')].map((b) => b.textContent.trim().slice(0, 30)),
      };
    });
    console.log('HEADER ' + JSON.stringify(this.f));
  },
  async expect() {
    const c = checks(); const f = this.f || {};
    if (!c.ok(!f.noHeader, `no Implement header on the page: ${f.body}`)) return c.failures;
    c.ok(f.scoreBoxes === 1, `score boxes in header ${f.scoreBoxes}`);
    c.ok(f.valueBoxes === 0, `value boxes in header ${f.valueBoxes}`);
    // The demo is read-only (ImplementPage readOnly): its header has Open MVP and Use case details only, Vibe and Uninstall exist on a real built session (--session).
    const demo = !this.args?.session && !(process.argv.includes('--session'));
    for (const [n, b] of [['Open', f.open], ['Vibe', f.vibe], ['Uninstall', f.uninstall]]) {
      if (demo && n !== 'Open') continue;
      if (!c.ok(b, `${n} button missing`)) continue;
      c.ok(b.top >= f.h2.bottom, `${n} not below the name`);
      if (f.meta) c.ok(b.top >= f.meta.bottom, `${n} not below the meta row`);
      if (f.value) c.ok(b.top < f.value.top, `${n} not above the value line`);
    }
    const row = [f.open, f.vibe, f.uninstall, f.more].filter(Boolean);
    c.ok(row.length >= (demo ? 2 : 3), `action row has ${row.length} actions: ${(f.buttons || []).join(' | ')}`);
    if (row.length >= 2) {
      const tops = row.map((b) => b.top);
      c.ok(Math.max(...tops) - Math.min(...tops) <= 4, `one row, tops ${tops}`);
      c.ok(row.every((b, i) => !i || row[i - 1].left < b.left), 'order left to right Open App, Vibe, Uninstall, last');
      c.ok(Math.abs(row[0].left - f.h2.left) <= 8, `left-aligned: first ${row[0].left} name ${f.h2.left}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
