// REQ-568: results nav is Overview + Use cases (no Assets/Business); Overview has a left panel Story + Documents; Documents lists the overall docs and only use cases with docs.
// Opens the read-only demo from Home (a fresh install has no run), then walks Review > Overview > Story > Documents > Use cases.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-568', title: 'Results nav: Overview + Use cases; Overview left panel Story and Documents', needs: [],
  route: () => '/',
  async steps(page, a) {
    // The demo row sits on the Start page (Get Started on Home).
    const demo = page.getByRole('button', { name: /Open the demo/ }).first();
    if (!(await demo.count())) await page.getByRole('button', { name: /Get Started/ }).first().click();
    await demo.waitFor({ state: 'visible', timeout: 60000 });
    await demo.click();
    this.nav = page.getByRole('navigation', { name: 'Results sections' });
    await this.nav.waitFor({ state: 'visible', timeout: 60000 });
    this.items = (await this.nav.locator('[data-results-nav-item]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim().replace(/ \d+$/, ''));
    this.assetsLike = await this.nav.getByText(/Assets|Business/).count();
    await this.nav.getByRole('tab', { name: /^Overview/ }).click();
    const story = page.locator('[data-overview-nav] [data-overview-panel="story"]');
    await story.waitFor({ timeout: 30000 });
    this.panels = await page.locator('[data-overview-nav] [data-overview-panel]').evaluateAll((e) => e.map((x) => x.getAttribute('data-overview-panel')));
    this.storyCurrent = await story.getAttribute('aria-current');
    await page.waitForTimeout(1500);
    this.summary = await page.locator('[data-executive-summary]').count();
    this.figures = await page.getByRole('region', { name: 'Figures of this run' }).count();
    this.storyText = (await page.locator('main, body').first().innerText()).replace(/\s+/g, ' ').slice(0, 400);
    await page.screenshot({ path: `${a.out}/shots/REQ-568_story_${page.viewportSize().width}.png` }).catch(() => {});
    await page.locator('[data-overview-nav] [data-overview-panel="documents"]').click();
    const docs = page.locator('[data-overview-documents]');
    await docs.waitFor({ timeout: 30000 });
    await docs.locator('[data-overall-doc]').first().waitFor({ timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
    this.overall = await docs.locator('[data-overall-doc]').evaluateAll((e) => e.map((x) => x.getAttribute('data-overall-doc')).sort());
    this.infographic = await docs.getByText(/infographic/i).count();
    this.ucDocs = await docs.locator('[data-doc-use-case]').count();
    await page.screenshot({ path: `${a.out}/shots/REQ-568_documents_${page.viewportSize().width}.png` }).catch(() => {});
    await this.nav.getByRole('tab', { name: /^Use cases/ }).click();
    await page.waitForTimeout(1500);
    this.ucRows = await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').count();
  },
  async expect() {
    const c = checks();
    c.ok(JSON.stringify([...this.items].sort()) === JSON.stringify(['Overview', 'Use cases']), `nav items ${JSON.stringify(this.items)}`);
    c.ok(this.assetsLike === 0, `nav has Assets/Business text (${this.assetsLike})`);
    c.ok(JSON.stringify(this.panels) === JSON.stringify(['story', 'documents']), `overview panels ${this.panels}`);
    c.ok(this.storyCurrent === 'page', `Story not current on open (${this.storyCurrent})`);
    c.ok(this.summary > 0 || this.figures > 0, `Story shows neither the executive summary nor the run figures: ${this.storyText}`);
    c.ok(JSON.stringify(this.overall) === JSON.stringify(['pdf', 'pptx', 'xlsx']), `overall docs ${this.overall}`);
    c.ok(this.infographic === 0, 'overall infographic listed');
    c.ok(this.ucRows > 0, `Use cases tab shows no rows (${this.ucRows})`);
    console.log(`REQ-568 story summary=${this.summary} figures=${this.figures} text=${this.storyText}`);
    console.log(`REQ-568 facts items=${this.items} panels=${this.panels} overall=${this.overall} ucWithDocs=${this.ucDocs} ucRows=${this.ucRows}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
