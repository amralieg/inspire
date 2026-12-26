import { raisePermissions } from './permissionBus.js';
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

// REQ-793 (C65-RUNLAUNCH-SYNC): the launch (POST /api/run) answers `launch_pending` the same way and is asked again through this same helper.
export async function askRunCheck(apiFetch, body, { signal, onPending, maxMs = RUN_CHECK_POLL_MAX_MS, now = Date.now, path = '/api/run/check', pendingKey = 'check_pending', raise = false } = {}) {
  const until = now() + maxMs;
  for (;;) {
    const got = await apiFetch(path, { raise, method: 'POST', body, signal });
    if (!got || !got[pendingKey] || now() >= until) return got;
    if (onPending) onPending(got);
    await pause(Math.min(Math.max(Number(got.retry_after_ms) || POLL_MS, 500), 10000), signal);
  }
}

export async function askRunCheckRaising(apiFetch, body, { live = () => true, ...options } = {}) {
  try {
    return await askRunCheck(apiFetch, body, { ...options, raise: false });
  } catch (err) {
    if (err?.name !== 'AbortError' && live()) raisePermissions(err?.body?.permissions);
    throw err;
  }
}
