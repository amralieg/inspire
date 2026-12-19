// wb39 probe: what the generated use-case App shows at its home route and first pages (buttons, links, text). The DIAG line is the output.
import { main } from './rowwalk.mjs';
const dump = (page) => page.evaluate(() => ({
  url: location.href,
  text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 1200),
  buttons: [...document.querySelectorAll('button,[role=tab],[role=button]')].map((b) => (b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 40)).filter(Boolean).slice(0, 60),
  links: [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')).slice(0, 30),
  data: [...new Set([...document.querySelectorAll('*')].flatMap((e) => e.getAttributeNames().filter((n) => n.startsWith('data-'))))].slice(0, 60),
}));
export const spec = {
  id: 'wb39probe', title: 'wb39 probe of the generated App', needs: [],
  route: () => '/',
  async steps(page) {
    await page.waitForTimeout(6000);
    const out = { home: await dump(page) };
    for (const h of out.home.links.slice(0, 3)) { await page.goto(page.url().split('#')[0] + h, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(5000); out[h] = await dump(page); }
    spec.seen = out;
  },
  async expect() { return ['DIAG ' + JSON.stringify(spec.seen)]; },
};
main(spec, import.meta.url);
