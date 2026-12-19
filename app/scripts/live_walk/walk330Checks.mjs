// REQ-330: the served page must load the built asset (the hash the brief names); no --hash given is a failure, never a pass.
export function checkHash(html, want) {
  const served = [...new Set(String(html || '').match(/index-[\w-]+\.js/g) || [])];
  if (!want) return { served, failures: ['no --hash given: the served asset cannot be compared with the build'] };
  return { served, failures: served.includes(want) ? [] : [`served ${served.join(',') || '(none)'} want ${want}`] };
}

// REQ-330 (REQ-506): Genie is the Genie mode of the Screen | Genie switch; the "Ask Genie about ..." buttons are per-item popovers, not the panel.
export async function openGeniePanel(page, settle) {
  const panel = page.locator('aside[aria-label="Ask Genie"]');
  if (!(await panel.count())) await page.locator('[data-mode-switch] [data-mode="genie"]').click();
  await panel.first().waitFor({ timeout: 30000 });
  if (settle) await settle(page, 1500);
}
