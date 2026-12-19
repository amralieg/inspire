// Wizard Next gate for the live walks: wait for Next, but a disabled Next that shows a reason (data-tree-min, role=alert) fails at once, naming it.
// The classifier may put a table the walk needs in Excluded; the user can include it (Include selected), so the walk does the same: user input wins.
export const BLOCKER = '[data-tree-min],[role=alert]';

export async function blockReason(page) {
  const texts = await page.locator(BLOCKER).allInnerTexts().catch(() => []);
  return texts.map((t) => String(t).trim()).filter(Boolean).join(' | ');
}

// Polls a disabled Next; throws "Next is disabled: <reason>" the first time a reason is on screen, "Next stayed disabled" after steps polls.
export async function waitNext(page, { steps = 120, ms = 5000, step = 'wizard' } = {}) {
  const b = page.getByRole('button', { name: 'Next', exact: true });
  for (let k = 0; await b.isDisabled(); k++) {
    const why = await blockReason(page);
    if (why) throw new Error(`Next is disabled on ${step}: ${why}`);
    if (k >= steps) throw new Error(`Next stayed disabled on ${step} for ${(steps * ms) / 1000} s with no reason on screen`);
    await page.waitForTimeout(ms); // domains grouping can take minutes
  }
  return b;
}

// Classify step: tick every Excluded row the walk's tables sit in and press Include selected. Returns the fqns moved.
// REQ-293: the classifier runs for a minute or more ("Classifying your catalogs 2 of 2"); the Excluded list is filled only when it ends, so wait for it first, or a table it excludes later (a money fact table) is never included and Discover reads one table.
export const CLASSIFYING = /^Classifying your /;
export async function includeExcluded(page, tables) {
  await page.getByText(CLASSIFYING).first().waitFor({ state: 'detached', timeout: 300000 }).catch(() => {});
  const list = page.locator('[data-tree-list=out]');
  const moved = [];
  for (const t of tables) {
    const parts = String(t).split('.');
    for (const fqn of [parts.join('.'), parts.slice(0, 2).join('.'), parts[0]]) { // the table, else its excluded schema, else its excluded catalog
      const item = list.locator(`[data-tree-item="${fqn}"]`);
      if (!(await item.count())) continue;
      await item.getByRole('checkbox').check(); moved.push(fqn); break;
    }
  }
  if (moved.length) await list.getByRole('button', { name: 'Include selected', exact: true }).click();
  return moved;
}

// REQ-764: the Match path's last step (Review and start) shows Start; the step root is the runs plan, not matchReview, so the walk waits for Start itself.
export const LAST_STEP = '[data-wiz-start]';

// REQ-764: press Next until the wizard shows the step `sel`. The last step has no Next (Start replaces it), so wait for the step first and never click a Next that is gone.
export async function reachStep(page, sel, next, { tries = 12, waitMs = 10000 } = {}) {
  for (let k = 0; k < tries; k++) {
    if (await page.locator(sel).waitFor({ timeout: waitMs }).then(() => true, () => false)) return;
    if (await page.getByRole('button', { name: 'Next', exact: true }).isVisible()) await next(); // a step still rendering has no Next to press yet (Start replaces it on the last step)
  }
  await page.locator(sel).waitFor({ timeout: waitMs });
}

// REQ-764: the session the second viewport watches is the one the first viewport launched (a.session is only set in the review phase).
export const watchSession = (a, meta) => a.session || meta.session || '';

// REQ-764: Review and start groups use cases by run ("Use cases: <first> (+N)") and lists the unmapped ones under "No supporting data: N use case(s)"; count every typed use case the page accounts for.
export function reviewUseCaseCount(text) {
  let n = 0;
  for (const m of String(text).matchAll(/Use cases: [^\n]*?(?:\(\+(\d+)\))?(?=\n|$)/g)) n += 1 + Number(m[1] || 0);
  const u = /No supporting data: (\d+) use case/.exec(text);
  return n + (u ? Number(u[1]) : 0);
}

// REQ-764: the Start button exists before Review and start has assigned the use cases ("Loading this step"), so poll the page text until every typed use case is accounted for; on timeout the error carries the page text.
export async function awaitReviewCount(readText, count, expected, { tries = 18, waitMs = 5000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  let t = '';
  for (let k = 0; k < tries; k++) {
    t = await readText();
    if (count(t) === expected) return expected;
    await sleep(waitMs);
  }
  throw new Error(`Review and start accounts for ${count(t)} of ${expected} typed use cases; page text: ${String(t).replace(/\s+/g, ' ').slice(0, 500)}`);
}
