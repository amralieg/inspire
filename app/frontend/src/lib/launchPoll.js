// REQ-C65-RUNLAUNCH: POST /api/run answers inside the Apps proxy limit. A launch that is still starting answers 202 { state: 'starting', launch_id };
// the page keeps asking GET /api/run/launch/:id until it holds the run (200) or the same refusal the launch would have had (the request's own error).
export const LAUNCH_POLL_MS = 2000;

export const isStarting = (data) => Boolean(data && data.state === 'starting' && data.launch_id);

// first: the answer of the POST. send(url, { signal }) reads one poll. onWaiting(message) tells the person what is happening in plain words.
export async function followLaunch(first, send, { signal, onWaiting = () => {}, pollMs = LAUNCH_POLL_MS } = {}) {
  let data = first;
  while (isStarting(data)) {
    onWaiting(data.message || 'go/inspire is still starting your run.');
    await new Promise((resolve) => setTimeout(resolve, pollMs));
    if (signal && signal.aborted) throw Object.assign(new Error('The launch check was cancelled.'), { name: 'AbortError' });
    data = await send(`/api/run/launch/${encodeURIComponent(data.launch_id)}`, { signal });
  }
  return data;
}
