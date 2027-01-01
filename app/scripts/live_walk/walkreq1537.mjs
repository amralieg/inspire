// REQ-1537: the generated PPTX has the use-case diagram on a slide of its own, the image covering at least 80% of the slide.
// Usage: --session <run id with saved documents incl. a PowerPoint>. Downloads the first .pptx listed in the Documents panel and reads its slide XML.
import { pptxXml } from './nw7lib.mjs';
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const notes = () => (globalThis.__req1537 ||= {});
export const spec = {
  id: 'REQ-1537', title: 'PPTX use-case diagram fills the slide (>= 80% of slide area), on its own slide', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    const n = notes(); Object.keys(n).forEach((k) => delete n[k]);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    await page.getByRole('tab', { name: /^Overview/ }).first().click(); await page.locator('[data-overview-panel=documents]').click(); await page.locator('[data-doc-file]').first().waitFor({ timeout: 60000 }).catch(() => {});
    const names = await page.locator('[data-doc-file]').evaluateAll((l) => l.map((x) => x.dataset.docFile));
    const name = names.find((x) => /\.pptx$/i.test(x)); n.name = name;
    if (!name) return;
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.getByRole('button', { name: `Download ${name}`, exact: true }).first().click()]);
    const p = `/tmp/req1537_${Date.now()}.pptx`; await d.saveAs(p);
    const files = pptxXml(p);
    const pres = files['ppt/presentation.xml'];
    const m0 = pres.match(/<p:sldSz[^>]*cx="(\d+)"[^>]*cy="(\d+)"/); const sw = m0 ? +m0[1] : 0; const sh = m0 ? +m0[2] : 0;
    n.slides = [];
    for (const f of Object.keys(files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))) {
      const x = files[f];
      const pics = [...x.matchAll(/<p:pic>[\s\S]*?<a:ext cx="(\d+)" cy="(\d+)"/g)];
      for (const m of pics) n.slides.push({ f, pics: pics.length, ratio: sw && sh ? (m[1] * m[2]) / (sw * sh) : 0 });
    }
  },
  async expect() {
    const c = checks(); const n = notes();
    c.ok(!!n.name, 'the Documents panel lists no PowerPoint file; generate overall docs first');
    c.ok((n.slides || []).some((s) => s.pics === 1 && s.ratio >= 0.8), `no slide holds one picture covering >= 80% of the slide: ${JSON.stringify(n.slides)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
