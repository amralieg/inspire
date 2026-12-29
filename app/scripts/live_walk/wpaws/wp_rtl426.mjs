import { checks, main } from '../rowwalk.mjs';
const ARABIC = 'شركة الأمل للتجزئة';
export const spec = {
  id: 'REQ-426', title: 'Arabic text in a text box and a table cell reads right to left and stays inside its box', needs: [],
  route: () => '/#/launch',
  async steps(page) {
    const box = page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division');
    await box.waitFor({ state: 'visible', timeout: 60000 });
    await box.fill(ARABIC);
    this.box = await box.evaluate((el) => ({ dir: el.getAttribute('dir'), computed: getComputedStyle(el).direction, fits: el.scrollWidth <= el.clientWidth + 1 }));
    this.cells = await page.evaluate(() => [...document.querySelectorAll('td,th')].map((c) => ({ dir: c.getAttribute('dir') || c.closest('[dir]')?.getAttribute('dir') || '', align: getComputedStyle(c).textAlign })));
    console.log(`REQ-426 Arabic text box: dir=${this.box.dir} computed=${this.box.computed} fits=${this.box.fits}; ${this.cells.length} table cells`);
  },
  async expect() {
    const c = checks();
    c.ok(this.box && this.box.dir, 'the text box sets no dir');
    c.ok(this.box && this.box.computed === 'rtl', `Arabic text in the box computes direction ${this.box && this.box.computed}, not rtl`);
    c.ok(this.box && this.box.fits, 'Arabic text overflows its text box');
    c.ok(this.cells.every((x) => x.align !== 'left' && x.align !== 'right'), 'a table cell aligns text to a physical side');
    return c.failures;
  },
};
main(spec, import.meta.url);
