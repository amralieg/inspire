import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export function signinPlan(env = process.env, argv = process.argv.slice(2)) {
  const host = (env.WALK_WS_HOST || '').replace(/\/$/, '');
  const out = env.WALK_WS_STORAGE_STATE || '';
  if (!host || !out) throw new Error('WALK_WS_HOST and WALK_WS_STORAGE_STATE must be set');
  return { host, out, dryRun: argv.includes('--dry-run') };
}

export async function saveSignedInState(plan, chromium) {
  mkdirSync(dirname(plan.out), { recursive: true });
  const browser = await chromium.launch({ headless: false });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${plan.host}/workspaces`);
  await page.waitForURL((u) => u.href.startsWith(`${plan.host}/`) && !/accounts\.google|login/.test(u.href), { timeout: 300000 });
  await ctx.storageState({ path: plan.out });
  await browser.close();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const plan = signinPlan();
  if (plan.dryRun) console.log(JSON.stringify(plan));
  else await saveSignedInState(plan, (await import('playwright')).chromium);
}
