// Shared helpers for the rc.7 live walk. Read-only by default: every non-GET request is aborted.
import { chromium } from 'playwright-core';
import { execFile } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';

const run = promisify(execFile);

export async function workspaceToken(profile) {
  const { stdout } = await run('databricks', ['auth', 'token', '--profile', profile], { maxBuffer: 1 << 20 });
  const token = JSON.parse(stdout).access_token;
  if (!token) throw new Error(`no access_token for profile ${profile}`);
  return token;
}

function guardedContext(browser, { token, hosts, readonly, blocked, pageErrors, failedRequests, viewport }) {
  return browser.newContext({ viewport, extraHTTPHeaders: { Authorization: `Bearer ${token}` } }).then(async (context) => {
    await context.route('**/*', (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (!hosts.has(url.host)) return route.abort('blockedbyclient');
      if (readonly && req.method() !== 'GET' && req.method() !== 'HEAD') {
        blocked.push(`${req.method()} ${url.pathname}`);
        return route.abort('blockedbyclient');
      }
      return route.continue();
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => pageErrors.push(String(e.message).slice(0, 300)));
    page.on('requestfailed', (r) => {
      if (hosts.has(new URL(r.url()).host)) failedRequests.push(`${r.method()} ${new URL(r.url()).pathname} ${r.failure()?.errorText}`);
    });
    page.setDefaultTimeout(15000);
    return { context, page };
  });
}

export async function openSession({ appUrl, extraUrls = [], profile, readonly, outDir, viewport = { width: 1280, height: 800 } }) {
  mkdirSync(outDir, { recursive: true });
  const token = await workspaceToken(profile);
  const hosts = new Set([appUrl, ...extraUrls].filter(Boolean).map((u) => new URL(u).host));
  const browser = await chromium.launch({ headless: true });
  const blocked = [];
  const pageErrors = [];
  const failedRequests = [];
  const { context, page } = await guardedContext(browser, { token, hosts, readonly, blocked, pageErrors, failedRequests, viewport });
  return {
    browser, context, page, hosts: [...hosts], blocked, pageErrors, failedRequests, outDir, readonly,
    async addIdentity(identityProfile) {
      const idToken = await workspaceToken(identityProfile);
      const second = await guardedContext(browser, { token: idToken, hosts, readonly, blocked, pageErrors, failedRequests, viewport });
      return { ...second, profile: identityProfile };
    },
    async close() {
      await browser.close();
    },
  };
}

// Locates a clickable by accessible name. Default is an EXACT name match, so "Archive use case"
// never matches "Unarchive use case". prefix=true anchors the start only (for names that carry a
// title, e.g. the rc.5 "Rename <use case>" pencil). Returns a Locator; count() is 0 when nothing matches.
export function findClickTarget(page, name, { prefix = false } = {}) {
  const nameOpt = prefix
    ? new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)
    : name;
  const opts = prefix ? { name: nameOpt } : { name: nameOpt, exact: true };
  return page.getByRole('button', opts)
    .or(page.getByRole('link', opts))
    .or(page.getByRole('tab', opts))
    .first();
}

export function newResults(meta) {
  return { ...meta, started: new Date().toISOString(), rows: [] };
}

export function saveResults(outDir, results) {
  results.finished = new Date().toISOString();
  writeFileSync(`${outDir}/results.json`, JSON.stringify(results, null, 2));
}
