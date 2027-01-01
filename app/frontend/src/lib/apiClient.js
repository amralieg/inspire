import { apiErrorDetail, parseApiErrorMessage } from './ucPermissionErrors.js';
import { raisePermissions } from './permissionBus.js';
import { withDeadline } from './startDeadline.js';
import { splitTechnical } from './plainText.js';
import { trackAi } from './aiStatus.js';
import { noteRunCurrencies } from './runCurrency.js';
import { followLaunch } from './launchPoll.js';

export const SHOWCASE_HEADER = 'X-Inspire-Showcase';

// A boot read (the App and Setup page reads that gate the first screen) answers within this bound. One that never answers
// rejects with the bound's error, flagged deadline: true, so the page shows its load error with Try again instead of a spinner forever.
export const BOOT_ANSWER_MS = 20000;
export const BOOT_TIMEOUT_TEXT = `go/inspire did not answer within ${BOOT_ANSWER_MS / 1000} seconds while it connected to the workspace.`;
const bootTimedOut = () => Object.assign(new Error(BOOT_TIMEOUT_TEXT), { deadline: true });
// Parsed JSON, or null when the server answers with a failure status. The body is read inside the deadline too.
export const bootRead = (url, init = {}) => withDeadline(async (signal) => {
  const resp = await fetch(url, { ...init, signal });
  return resp.ok ? resp.json() : null;
}, { ms: BOOT_ANSWER_MS, error: bootTimedOut() });

export function requestHeaders(token, databricksHost, extra = {}, showcase = '') {
  const headers = { ...extra };
  if (showcase) {
    headers[SHOWCASE_HEADER] = showcase;
    return headers;
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers['X-DB-PAT-Token'] = token;
  }
  if (databricksHost) headers['X-Databricks-Host'] = databricksHost;
  return headers;
}

// raise: false keeps the grants on the error for the caller only, for a check that shows its own grant (the output folder check).
export async function responseError(resp, { raise = true } = {}) {
  const errText = await resp.text().catch(() => '');
  let parsed;
  try {
    parsed = JSON.parse(errText);
  } catch {
    parsed = undefined;
  }
  const message = parsed === undefined || typeof parsed === 'string' ? parseApiErrorMessage(errText) : apiErrorDetail(parsed);
  const err = new Error(message || `The request failed (HTTP ${resp.status})`);
  err.status = resp.status;
  err.body = parsed && typeof parsed === 'object' ? parsed : null;
  err.showcase = resp.status === 403 && err.body?.showcase === true;
  // Every failed request reaches the App-level Permission Required dialog when it carries grants.
  if (raise) raisePermissions(err.body?.permissions);
  // dialog: the Permission Required dialog was raised from this refusal. A page then shows no second message next to it (REQ-220).
  err.dialog = Boolean(raise) && Array.isArray(err.body?.permissions) && err.body.permissions.length > 0;
  return err;
}

// RC3-04: a request that gets no answer rejects with the browser's own TypeError ("Failed to fetch"). It becomes the plain
// network sentence (one source: the network cause), the browser error kept on `cause`. A cancel stays a cancel.
const networkError = (cause) => Object.assign(new Error(splitTechnical('Failed to fetch').plain, { cause }), { status: 0, network: true });
const NETWORK_RETRY_MS = 700;

// W66 (REQ-E2E-01): the one place a lapsed sign-in is met for every read (send, Monitor): ask once more after a second (a renewed token answers);
// still 401: one reload per minute lets the Apps sign-in round trip restore the page (the hash keeps it), then the 401 reaches the caller (FX-39b banner).
const SIGN_IN_RETRY_MS = 1000;
const RELOAD_KEY = 'inspire.signInReload';
// REQ-1234: the reload drops the open Start wizard (page state). The page that holds the wizard marks it open here; one made within a few seconds of the sign-in reload opens it again (its draft is kept).
const WIZARD_KEY = 'inspire.wizardOpen';
const RELOAD_RESUME_MS = 15000;
export const markWizardOpen = (open) => { try { if (open) globalThis.sessionStorage?.setItem(WIZARD_KEY, '1'); else globalThis.sessionStorage?.removeItem(WIZARD_KEY); } catch { /* storage off */ } };
export const wizardOpenAfterReload = () => {
  try { return globalThis.sessionStorage?.getItem(WIZARD_KEY) === '1' && Date.now() - Number(globalThis.sessionStorage?.getItem(RELOAD_KEY) || 0) < RELOAD_RESUME_MS; } catch { return false; }
};
export async function fetchRenewing(url, init, { read = true } = {}) {
  let resp = await fetch(url, init);
  if (resp.status !== 401 || !read || init?.headers?.[SHOWCASE_HEADER]) return resp;
  await new Promise((r) => setTimeout(r, SIGN_IN_RETRY_MS));
  resp = await fetch(url, init);
  const last = Number(globalThis.sessionStorage?.getItem(RELOAD_KEY) || 0);
  if (resp.status !== 401 || Date.now() - last <= 60000) return resp;
  globalThis.sessionStorage?.setItem(RELOAD_KEY, String(Date.now()));
  globalThis.location.reload();
  return new Promise(() => {});
}

async function send(url, init, { retry = false } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await fetchRenewing(url, init, { read: retry });
    } catch (e) {
      if (e?.name === 'AbortError') throw e;
      if (!retry || attempt > 0) throw networkError(e);
      await new Promise((r) => setTimeout(r, NETWORK_RETRY_MS));
    }
  }
}

// C67-START-SYNC-ROUTES: a start route that is still starting answers 202 { state: 'starting', launch_id }; the answer it will have is read on
// GET /api/run/launch/:id (one read, retried once when it gets no answer). A JSON write follows it here, so every start route's caller gets the final answer.
const readLaunch = ({ token, databricksHost, showcase = '' }, raise) => async (url, { signal } = {}) => {
  const resp = await send(url, { signal, headers: requestHeaders(token, databricksHost, {}, showcase) }, { retry: true });
  if (!resp.ok) throw await responseError(resp, { raise });
  return resp.json();
};

export function makeApiFetch({ token, databricksHost, showcase = '' } = {}) {
  // raise: false for a check or probe that shows its own refusal inline, so the App-level dialog does not open over it.
  // A read is tried once more when it gets no answer; a write never is. RC3-W2b-04: { method, body } make it a write (the wizard's run check is a POST).
  // follow: true makes a write that answers 202 starting follow the launch (the launch and Run again pages follow it themselves, with their own words).
  return (url, { raise = true, method, body, signal, follow = false } = {}) => trackAi(url, async () => {
    const resp = await send(url, { method, body, signal, headers: requestHeaders(token, databricksHost, body ? { 'Content-Type': 'application/json' } : {}, showcase) }, { retry: !method });
    if (!resp.ok) throw await responseError(resp, { raise });
    const first = await resp.json();
    const data = follow ? await followLaunch(first, readLaunch({ token, databricksHost, showcase }, raise), { signal }) : first;
    noteRunCurrencies([...(Array.isArray(data?.sessions) ? data.sessions : []), data?.session]); // C47-I38-BUG-21: every page that reads a run learns the run's recorded currency
    return data;
  });
}

// One send for every JSON write; `text` is the body already as JSON text.
const sendText = ({ token, databricksHost, showcase = '' }, method, url, text, { signal, raise = true } = {}) => trackAi(url, async () => {
  const resp = await send(url, {
    method,
    headers: requestHeaders(token, databricksHost, { 'Content-Type': 'application/json' }, showcase),
    body: text,
    signal,
  });
  if (!resp.ok) throw await responseError(resp, { raise });
  return followLaunch(await resp.json(), readLaunch({ token, databricksHost, showcase }, raise), { signal });
});

const makeApiSendJson = (method) => (auth = {}) => (url, body, opts) => sendText(auth || {}, method, url, JSON.stringify(body), opts);

export const makeApiPostJson = makeApiSendJson('POST');
// A POST whose body is already JSON text, in the shape of a fetch init ({ body, signal }); the text is sent as it is, never read back.
export const makeApiPostText = (auth = {}) => (url, { body, signal, raise } = {}) => sendText(auth || {}, 'POST', url, body, { signal, raise });
// REQ-435: the same call with PUT, for the saved Value at stake answers.
export const makeApiPutJson = makeApiSendJson('PUT');

const prefetched = new Map();
export function prefetchReads(urls, read) {
  for (const url of urls) {
    let reading;
    try { reading = Promise.resolve(read(url)); } catch { reading = Promise.resolve(null); }
    prefetched.set(url, reading.catch(() => null));
  }
}
export function takePrefetched(url) {
  const kept = prefetched.get(url);
  prefetched.delete(url);
  return kept;
}
