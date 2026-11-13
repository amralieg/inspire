#!/usr/bin/env node
// Self-tests for the rc.7 walk helpers. Local only: no App, no workspace, no network.
// Browser checks run against static HTML fixtures set with page.setContent().
//   node selftest.mjs        (exit 0 = all pass, 1 = any fail)
import { chromium } from 'playwright-core';
import { findClickTarget } from './lib.mjs';
import { titleMatches } from './checks.mjs';

let failed = 0;
let passed = 0;
const ok = (label) => { passed += 1; console.log(`PASS ${label}`); };
const bad = (label, why) => { failed += 1; console.log(`FAIL ${label}: ${why}`); };

async function expectThrow(label, fn, mustContain) {
  try {
    await fn();
    bad(label, 'expected a throw, got none');
  } catch (err) {
    if (mustContain && !String(err.message).includes(mustContain)) bad(label, `threw "${err.message}" without "${mustContain}"`);
    else ok(label);
  }
}

// ---- titleMatches (pure) ----
{
  const name = 'Remind first-time customers who are overdue for a second visit';
  try {
    titleMatches(`  ${name}\n`, name);
    ok('titleMatches: equal title (whitespace-normalised) passes');
  } catch (err) { bad('titleMatches: equal title passes', err.message); }

  await expectThrow('titleMatches: wrong title fails',
    async () => titleMatches('Build', name), 'does not equal expected name');
  await expectThrow('titleMatches: near-miss title fails (technique suffix kept)',
    async () => titleMatches(`${name} using survival analysis`, name), 'does not equal expected name');
  await expectThrow('titleMatches: empty expected name refuses to pass',
    async () => titleMatches(name, ''), 'no expected use case name');
  await expectThrow('titleMatches: placeholder expected name cannot match the real title',
    async () => titleMatches(name, 'use case name'), 'does not equal expected name');
}

// ---- findClickTarget (browser, static fixtures) ----
let browser;
try {
  browser = await chromium.launch({ headless: true });
} catch (err) {
  bad('browser launch', `chromium unavailable for the fixture tests: ${err.message.split('\n')[0]}`);
}

async function fixture(html) {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><body>${html}</body>`);
  return page;
}

if (browser) {
  const tabs = '<button id="tab-archived">Archived 0</button><button id="tab-active">Active 17</button>';
  const archiveBtn = '<button id="arch" aria-label="Archive use case"></button>';
  const unarchiveBtn = '<button id="unarch" aria-label="Unarchive use case"></button>';
  const renameBtn = '<button id="rn" aria-label="Rename Remind first-time customers">pencil</button>';

  // Both present: exact "Archive use case" must pick the Archive button, never Unarchive or the tab.
  {
    const page = await fixture(`${tabs}${archiveBtn}${unarchiveBtn}`);
    const id = await findClickTarget(page, 'Archive use case').getAttribute('id');
    id === 'arch' ? ok('exact "Archive use case" picks the Archive button') : bad('exact "Archive use case" picks the Archive button', `got #${id}`);
    await page.close();
  }

  // Must-exclude: only Unarchive present. "Archive use case" must NOT match "Unarchive use case".
  {
    const page = await fixture(`${tabs}${unarchiveBtn}`);
    const n = await findClickTarget(page, 'Archive use case').count();
    n === 0 ? ok('"Archive use case" does not match "Unarchive use case" (must-exclude)') : bad('"Archive use case" does not match "Unarchive use case"', `matched ${n}`);
    await page.close();
  }

  // Exact "Unarchive use case" picks the Unarchive button.
  {
    const page = await fixture(`${tabs}${archiveBtn}${unarchiveBtn}`);
    const id = await findClickTarget(page, 'Unarchive use case').getAttribute('id');
    id === 'unarch' ? ok('exact "Unarchive use case" picks the Unarchive button') : bad('exact "Unarchive use case" picks the Unarchive button', `got #${id}`);
    await page.close();
  }

  // Tab names carry a count ("Archived 0"), so an exact "Archived" must not hit the tab; the walk falls back to text.
  {
    const page = await fixture(`${tabs}`);
    const n = await findClickTarget(page, 'Archived').count();
    n === 0 ? ok('exact "Archived" does not match tab "Archived 0" (walk falls back to text)') : bad('exact "Archived" does not match "Archived 0"', `matched ${n}`);
    await page.close();
  }

  // Prefix mode for the rc.5 "Rename <use case>" pencil.
  {
    const page = await fixture(`${renameBtn}${archiveBtn}`);
    const id = await findClickTarget(page, 'Rename', { prefix: true }).getAttribute('id');
    id === 'rn' ? ok('prefix "Rename" picks "Rename <use case>"') : bad('prefix "Rename" picks "Rename <use case>"', `got #${id}`);
    await page.close();
  }

  // Must-exclude for prefix: "Archive use case" prefix does not match "Unarchive use case" (anchored start).
  {
    const page = await fixture(`${unarchiveBtn}`);
    const n = await findClickTarget(page, 'Archive use case', { prefix: true }).count();
    n === 0 ? ok('prefix "Archive use case" is anchored and does not match "Unarchive use case"') : bad('prefix anchored', `matched ${n}`);
    await page.close();
  }

  await browser.close();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
