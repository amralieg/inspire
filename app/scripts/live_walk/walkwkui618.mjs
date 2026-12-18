// wkui (REQ-618): Report issue on a build's page shows the errors collected from the job logs and Genie, with no internal customer information (paths, workspace host names, e-mail addresses, IPs).
// Usage: --session <run id> --uc <use case id, e.g. N01-U01>. Opens #/implement/<uc>?session=<id>, clicks Report issue, reads the dialog text. One screenshot per viewport: shots/REQ-618_<viewport>.png.
import { checks, main } from './rowwalk.mjs';
const notes = () => (globalThis.__wkui618 ||= {});
export const LEAKS = [
  [/\/Workspace\/(Users|Repos|Shared)\/\S+/i, 'a workspace path'],
  [/\/Volumes\/\S+/i, 'a volume path'],
  [/[\w.+-]+@[\w-]+\.[\w.-]+/, 'an e-mail address'],
  [/\b(?:\d{1,3}\.){3}\d{1,3}\b/, 'an IP address'],
  [/\b[\w-]+\.(?:\d+\.)?(?:gcp|azure|cloud)\.databricks\.com\b|\bdbc-[\w-]+\.cloud\.databricks\.com\b|\.databricksapps\.com\b/i, 'a workspace host name'],
  [/\b(?:dapi|dose)[0-9a-f]{20,}\b/i, 'a token'],
];
export function leaksIn(text) { return LEAKS.filter(([re]) => re.test(text)).map(([, why]) => why); }
export const spec = {
  id: 'REQ-618', title: 'Report issue shows errors collected from the job logs, with no internal customer information', needs: ['session', 'uc'],
  route: (a) => `/#/implement/${a.uc}?session=${a.session}`,
  async steps(page) {
    const n = notes(); Object.keys(n).forEach((k) => delete n[k]);
    const btn = page.locator('[data-diagnostics-report]').first();
    await btn.waitFor({ timeout: 60000 }).catch(() => {});
    n.button = await page.locator('[data-diagnostics-report]').count();
    if (!n.button) { n.page = (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 500); return; }
    await btn.click();
    await page.locator('[data-diagnostics-text]').first().waitFor({ timeout: 90000 }).catch(() => {});
    n.text = await page.locator('[data-diagnostics-text]').first().innerText().catch(() => '');
    n.dialog = (await page.locator('[data-diagnostics-dialog]').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400);
  },
  async expect() {
    const c = checks(); const n = notes();
    c.ok(n.button, 'BLOCKED: no Report issue button on the build page (no build or no failure yet): ' + (n.page || ''));
    if (!n.button) return c.failures;
    c.ok(n.text && n.text.length > 40, 'the Report issue dialog shows no report text: ' + (n.dialog || ''));
    const t = n.text || '';
    c.ok(/^Errors\b/m.test(t), 'the report has no "Errors" section collected from the job logs and Genie; sections: ' + (t.match(/^[A-Z][A-Za-z ]+( \(\d+.*\))?$/gm) || []).slice(0, 12).join(' | '));
    c.ok(/Job runs \(/.test(t), 'the report has no "Job runs" section');
    const bad = leaksIn(t);
    c.ok(!bad.length, 'the report shows internal information: ' + bad.join(', '));
    console.log('WKUI618 REPORT ' + t.replace(/\s+/g, ' ').slice(0, 1500));
    return c.failures;
  },
};
main(spec, import.meta.url);
