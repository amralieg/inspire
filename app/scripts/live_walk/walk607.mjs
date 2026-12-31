// REQ-607: a build (finished or failed) on the Build page shows a "Follow the job in Databricks" link to the job run that created it, so the logs can be traced.
// Usage: --session <run id> --build "<title of a build that has a run>" [--runid <implement_run_id>]
import { checks, main } from './rowwalk.mjs';
import { BUILD_TAB, railOf } from './walk091.mjs';
export const spec = {
  id: 'REQ-607', title: 'Build page: Follow the job in Databricks link to the build run', needs: ['session', 'build'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.waitForTimeout(4000);
    const tab = page.getByRole('tab', { name: BUILD_TAB }).or(page.getByRole('link', { name: BUILD_TAB })).or(page.getByRole('button', { name: BUILD_TAB }));
    await tab.first().click({ timeout: 30000 });
    await page.waitForTimeout(4000);
    await railOf(page).getByText(a.build, { exact: false }).first().click({ timeout: 30000 });
    await page.waitForTimeout(3000);
  },
  async expect(page, a) {
    const c = checks();
    const link = page.locator('[data-progress-card] [data-build-job-link]');
    if (!(await c.visible(link, 'no "Follow the job in Databricks" link [data-build-job-link] on the build progress card', 40000))) return c.failures;
    const href = (await link.first().getAttribute('href')) || '';
    console.log(`REQ-607 href=${href.replace(/https?:\/\/[^/]+/, '<host>')}`);
    c.ok(/^https?:\/\//.test(href) && /run/.test(href), `link href is not a job run URL: ${href}`);
    if (a.runid) c.ok(href.includes(String(a.runid)), `link does not point at run ${a.runid}`);
    c.ok((await link.first().getAttribute('target')) === '_blank', 'link does not open in a new tab');
    await page.screenshot({ path: `${a.out}/shots/REQ-607.png` }).catch(() => {});
    return c.failures;
  },
};
main(spec, import.meta.url);
