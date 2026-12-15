// C79-JOURNEY-RED: the waits of journey.mjs, free of Playwright so a unit test can drive them with a fake clock.
// The product bounds both waits at RUN_CHECK_POLL_MAX_MS = 360000 (runCheckAsk.js): the run check keeps Next off and shows "Check again" after that,
// and a launch answers `launch_pending` for up to that long. A walk wait must outlast the bound, or it fails on a slow workspace that is still inside it.
export const PRODUCT_BOUND_MS = 360000;
export const NEXT_MAX_MS = 900000; // two product bounds plus margin: one "Check again" round
export const LAUNCH_MAX_MS = PRODUCT_BOUND_MS + 120000;

// Polls `done` every pollMs until true or maxMs passes. Returns whether it became true.
export async function pollUntil(done, { maxMs, pollMs = 3000, sleep, now = Date.now }) {
  const end = now() + maxMs;
  for (;;) {
    if (await done()) return true;
    if (now() >= end) return false;
    await sleep(pollMs);
  }
}

// Waits for the wizard's Next to enable. Once the product's own bound has passed with Next still off, the person's next move is the
// "Check again" button the wizard offers: press it (when shown) and wait one more round. Never presses Next itself and never skips a check.
export async function waitNextEnabled({ disabled, checkAgainVisible, pressCheckAgain, sleep, now = Date.now, maxMs = NEXT_MAX_MS, pollMs = 5000 }) {
  let since = now();
  const ok = await pollUntil(async () => {
    if (!(await disabled())) return true;
    if (now() - since >= PRODUCT_BOUND_MS + 10000 && (await checkAgainVisible())) { await pressCheckAgain(); since = now(); }
    return false;
  }, { maxMs, pollMs, sleep, now });
  return ok;
}
