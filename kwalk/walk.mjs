#!/usr/bin/env node
// rc.7 live walk runner. One browser, rows run in order.
//
//   node walk.mjs --app <InspireAppUrl> [--mvp <MvpAppUrl>] [--runner R1|R2|R3a|R3b] [--groups G1,G4] [--req 001,021]
//                 [--profile my-uae] [--out <dir>] [--write] [--list]
//
// Default is READ-ONLY: every non-GET request to the App is aborted, and steps wrapped in
// ['write', step] are skipped (row status BLOCKED-READONLY). --write runs them; use it only on
// the rc.7 install during the live walk.
import { mkdirSync } from 'node:fs';
import { openSession, newResults, saveResults, findClickTarget } from './lib.mjs';
import { ROWS, GROUPS, LOOK, PROCESS_SKIPPED } from './plan.mjs';
import { runCheck } from './checks.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
  return acc;
}, []));

const RAG = { PASS: '🟢', FAIL: '🔴', 'BLOCKED-READONLY': '🟡', MANUAL: '🟡', 'NOT-RUN': '⚫', CI: '🟡' };
const selectedGroups = args.groups ? args.groups.split(',') : null;
const selectedReqs = args.req ? args.req.split(',') : null;
const selectedRunner = args.runner || null;
const mvpEUrl = args['mvp-e'] || '';

const rows = ROWS.filter((r) => (!selectedRunner || GROUPS[r.group].runner === selectedRunner)
  && (!selectedGroups || selectedGroups.includes(r.group))
  && (!selectedReqs || selectedReqs.some((q) => r.req.endsWith(q))));

if (args.list) {
  for (const r of rows) console.log(`${r.req}\t${r.group}\t${r.app}\t${r.title}`);
  console.log(`${rows.length} rows; process rows skipped: ${PROCESS_SKIPPED.length}`);
  process.exit(0);
}

const appUrl = args.app;
const mvpUrl = args.mvp || '';
const write = Boolean(args.write);
const profile = args.profile || 'my-uae';
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const outDir = args.out || `<MAC_HOME>/claude/inspire/kwalk/runs/${write ? 'live' : 'readonly'}_${stamp}`;
mkdirSync(`${outDir}/shots`, { recursive: true });


const results = newResults({ appUrl, mvpUrl, profile, write, groups: GROUPS, rowsRun: rows.length, processSkipped: PROCESS_SKIPPED });
const session = appUrl || mvpUrl
  ? await openSession({ appUrl: appUrl || mvpUrl, extraUrls: [mvpUrl, mvpEUrl], profile, readonly: !write, outDir })
  : null;

async function clickTab(page, label) {
  await page.getByText(label, { exact: true }).filter({ visible: true }).first().click();
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(3000); // the App renders the tab after the click; networkidle comes too early
  // rc.8 hydrates each tab after the click ("Analyzing results...", "Hydrating ..."). Wait for it to finish, up to 90 s.
  const t0 = Date.now();
  while (Date.now() - t0 < 90000) {
    const body = await page.locator('body').innerText().catch(() => '');
    if (!/Analyzing results|Hydrating|Loading the use case/i.test(body)) break;
    await page.waitForTimeout(2000);
  }
}

async function runStep(page, step, ctx) {
  const [kind, a, b] = step;
  switch (kind) {
    case 'tab': return clickTab(page, a);
    case 'click':
    case 'clickPrefix': {
      const byRole = findClickTarget(page, a, { prefix: kind === 'clickPrefix' });
      const target = (await byRole.count()) ? byRole : page.getByText(a, { exact: true }).filter({ visible: true }).first();
      await target.click();
      await page.waitForLoadState('networkidle').catch(() => {});
      return;
    }
    case 'see': return page.getByText(a).filter({ visible: true }).first().waitFor({ state: 'visible', timeout: 15000 });
    case 'notSee': return page.getByText(a).filter({ visible: true }).first().waitFor({ state: 'hidden', timeout: 5000 });
    case 'shot': {
      const file = `${ctx.outDir}/shots/${ctx.slug}__${a}.png`;
      await page.screenshot({ path: file });
      ctx.shots.push(file);
      return;
    }
    case 'size': return page.setViewportSize({ width: a, height: b });
    case 'custom': {
      const ev = await runCheck(a, page, b);
      ctx.evidence.push(`${a}: ${ev}`);
      return;
    }
    case 'wait': return page.waitForTimeout(a);
    case 'as': {
      if (a === 'first') return session.page;
      if (a !== 'second') throw new Error(`unknown identity ${a}`);
      if (!args.profile2) throw new Error('needs --profile2 <second identity CLI profile>');
      if (!ctx.second) ctx.second = await session.addIdentity(args.profile2);
      await ctx.second.page.goto(ctx.baseUrl, { waitUntil: 'networkidle' });
      return ctx.second.page;
    }
    case 'manual': ctx.manual.push(a); return;
    case 'cli': ctx.manual.push(`CLI: ${a}`); return;
    case 'write': {
      if (!write) { ctx.blocked.push(JSON.stringify(a)); return; }
      return runStep(page, a, ctx);
    }
    default: throw new Error(`unknown step ${kind}`);
  }
}

const rag = (status) => RAG[status] || '⚫';
const summary = [];

for (const row of rows) {
  const started = Date.now();
  const ctx = { outDir, slug: row.slug, shots: [], evidence: [], manual: [], blocked: [] };
  const base = { req: row.req, group: row.group, app: row.app, title: row.title, slug: row.slug };
  let status;
  let failedStep = null;
  let errors = [];

  if (row.app === 'cli' || row.app === 'ci') {
    ctx.manual = row.steps.filter((s) => s[0] === 'cli' || s[0] === 'manual').map((s) => s[1]);
    status = 'MANUAL';
  } else if (row.app === 'mvp' && !(row.mvpSlot === 'E' ? mvpEUrl : mvpUrl)) {
    status = 'NOT-RUN';
    ctx.evidence.push(row.mvpSlot === 'E' ? 'needs --mvp-e <MVP-E URL>' : 'needs --mvp <MVP App URL> from a built MVP');
  } else if (row.steps.some((st) => st[0] === 'as') && !args.profile2) {
    status = 'NOT-RUN';
    ctx.evidence.push('needs --profile2 <second identity CLI profile>');
  } else if (!session) {
    status = 'NOT-RUN';
    ctx.evidence.push('no URL given');
  } else {
    const { page } = session;
    const baseUrl = row.app === 'mvp' ? (row.mvpSlot === 'E' ? mvpEUrl : mvpUrl) : `${appUrl.replace(/#.*$/, '')}#/run`;
    ctx.baseUrl = baseUrl;
    const beforeErr = session.pageErrors.length;
    const beforeBlocked = session.blocked.length;
    let current = page;
    try {
      await current.goto(baseUrl, { waitUntil: 'networkidle' });
      await current.waitForTimeout(5000); // rc.8 renders the first route late; a tab clicked before that is overwritten
      for (let i = 0; i < row.steps.length; i += 1) {
        try {
          const next = await runStep(current, row.steps[i], ctx);
          if (next) current = next;
        } catch (e) {
          failedStep = { index: i, step: row.steps[i], error: String(e.message || e).split('\n')[0].slice(0, 300) };
          break;
        }
      }
    } catch (e) {
      failedStep = { index: -1, step: 'goto', error: String(e.message || e).split('\n')[0].slice(0, 300) };
    }
    if (failedStep) {
      const file = `${outDir}/shots/${row.slug}__FAIL.png`;
      await page.screenshot({ path: file }).catch(() => {});
      ctx.shots.push(file);
    }
    if (ctx.second) await ctx.second.context.close();
    errors = session.pageErrors.slice(beforeErr);
    const blockedHttp = session.blocked.slice(beforeBlocked);
    if (blockedHttp.length) ctx.blocked.push(...blockedHttp.map((b) => `HTTP ${b}`));
    if (failedStep) status = 'FAIL';
    else if (errors.length) { status = 'FAIL'; failedStep = { index: -2, step: 'pageerror', error: errors[0] }; }
    else if (ctx.blocked.length) status = 'BLOCKED-READONLY';
    else if (ctx.manual.length) status = 'MANUAL';
    else status = 'PASS';
  }

  const rowResult = {
    ...base,
    runner: GROUPS[row.group].runner,
    status,
    rag: rag(status),
    failedStep,
    evidence: ctx.evidence,
    manual: ctx.manual,
    look: LOOK[row.req] || null,
    blockedWrites: ctx.blocked,
    shots: ctx.shots,
    pageErrors: errors || [],
    durationMs: Date.now() - started,
  };
  results.rows.push(rowResult);
  summary.push(`${rag(status)} ${row.req} ${status.padEnd(16)} ${row.title.slice(0, 70)}`);
  console.log(summary[summary.length - 1]);
  saveResults(outDir, results);
}

if (session) await session.close();
results.summary = Object.fromEntries(['PASS', 'FAIL', 'BLOCKED-READONLY', 'MANUAL', 'NOT-RUN'].map((k) => [k, results.rows.filter((r) => r.status === k).length]));
saveResults(outDir, results);
console.log(`\n${outDir}/results.json`, JSON.stringify(results.summary));
