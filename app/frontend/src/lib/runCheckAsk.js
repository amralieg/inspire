// REQ-793 (C65-CLS5K): POST /api/run/check answers `check_pending` within a fixed bound while a large scope is still checked in the background.
// The caller asks again (the server joins the same check, so no read is repeated) until the answer settles, the signal aborts, or maxMs passes
// (then the last pending answer is returned, and the wizard keeps Next off and offers Check again).
export const RUN_CHECK_POLL_MAX_MS = 360000;
const POLL_MS = 3000;

const pause = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) { reject(Object.assign(new Error('aborted'), { name: 'AbortError' })); return; }
  const timer = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => { clearTimeout(timer); reject(Object.assign(new Error('aborted'), { name: 'AbortError' })); }, { once: true });
});

export async function askRunCheck(apiFetch, body, { signal, onPending, maxMs = RUN_CHECK_POLL_MAX_MS, now = Date.now } = {}) {
  const until = now() + maxMs;
  for (;;) {
    const got = await apiFetch('/api/run/check', { raise: false, method: 'POST', body, signal });
    if (!got || !got.check_pending || now() >= until) return got;
    if (onPending) onPending(got);
    await pause(Math.min(Math.max(Number(got.retry_after_ms) || POLL_MS, 500), 10000), signal);
  }
}
