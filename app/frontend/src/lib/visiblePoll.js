// REQ-806 CC-6: the one client poller. Runs `fn` every `ms`, skips a tick while the tab is hidden or the last call is still pending,
// reads once at once when the tab shows again, and stops on the returned function (call it on unmount).
export function pollEvery(fn, ms) {
  let busy = false;
  const run = () => {
    if (busy || (typeof document !== 'undefined' && document.hidden)) return;
    busy = true;
    Promise.resolve().then(fn).catch(() => {}).finally(() => { busy = false; });
  };
  const timer = setInterval(run, ms);
  const onShow = () => run();
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onShow);
  return () => {
    clearInterval(timer);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onShow);
  };
}
