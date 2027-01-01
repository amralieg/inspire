// Pure verdicts for the Open MVP page rows B05 and B06 (REQ-E2E-01), kept apart from the browser so fixtures can pin them.
// Input is text read from the page: `summary` is the "Build summary" region, `body` the whole page, `alerts` the role=alert texts.
// Build warnings ("Notebook: No data yet ...") are legitimate content on a built page, so they are never matched as an empty shell.
const SUMMARY_EMPTY = /No MVP started yet|Loading the build|building now/i;
const SUMMARY_READY = /(\d+) of \d+ MVPs? ready/i;
const ALERT_BAD = /Build failed|The request failed/i;
// Asset state labels the Build page shows in error tone (frontend/src/lib/implementControl.js).
const ASSET_BAD = /Compute failed|Cannot read|In the trash|Check failed|Runs unknown|App (?:crashed|error|failed)/i;

export function mvpPageData({ summary = '', alerts = [], body = '', uc = '' }) {
  if (!summary.trim()) return { rag: 'FAIL', cause: 'empty shell: no Build summary on the page' };
  const bad = ALERT_BAD.exec(alerts.join(' / '));
  if (bad) return { rag: 'FAIL', cause: `page alert shows "${bad[0]}"` };
  const ready = SUMMARY_READY.exec(summary);
  // REQ-1170: the Build summary is session-wide; a banner naming only OTHER use cases building or queued (REQ-355 title "N MVP queued") does not make the opened, built use case an empty shell.
  if (uc && !ready && /(?:building now|queued)/i.test(summary) && !summary.toLowerCase().includes(uc.toLowerCase()) && body.includes(uc) && /Open App/.test(body)) return { rag: 'PASS' };
  if (SUMMARY_EMPTY.test(summary) || !ready) return { rag: 'FAIL', cause: `empty shell: Build summary reads "${summary.replace(/\s+/g, ' ').slice(0, 80)}"` };
  if (!Number(ready[1])) return { rag: 'FAIL', cause: `no MVP ready: "${ready[0]}"` };
  return { rag: 'PASS' };
}

// The assets the Build page header lists as delivered, as a Set of the labels below, or null when the page has no such line (then all four are asked).
export function deliveredAssets(text) {
  const line = /((?:\d+ (?:Genie Agents?|Apps?|Dashboards?|Alerts?)(?:, | and )?)+) delivered/i.exec(text);
  if (!line) return null;
  const names = { genie: 'Genie Agent', app: 'App', dashboard: 'Dashboard', alert: 'Alert' };
  return new Set([...line[1].matchAll(/(\d+) (genie|app|dashboard|alert)/gi)].filter((m) => Number(m[1])).map((m) => names[m[2].toLowerCase()]));
}

// E2E-01 spec (app/docs/requirements/ledger.md): "run MVP -> App/dashboard/Genie/alert green". Green = App Running, Dashboard Published, Genie Agent Live, an Alert present and OK, Triggered or Not checked yet, no asset in an error state.
export function mvpAssetsGreen({ body = '' }) {
  const text = body.replace(/\s+/g, ' ');
  const bad = ASSET_BAD.exec(text);
  // The cause carries the page text around the match, so a prose hit is told from an asset tile state without a rerun.
  if (bad) return { rag: 'FAIL', cause: `asset in error state: "${bad[0]}" in "...${text.slice(Math.max(0, bad.index - 120), bad.index + bad[0].length + 160)}..."` };
  // REQ-1197: when the page header says what the build delivered ("2 Genie Agents, 2 Apps delivered"), only those assets are asked to be green; an asset the spec never requested is not a defect.
  const asked = deliveredAssets(text);
  const missing = [['App', /App\W{0,6}Running\b/i], ['Dashboard', /Dashboard\W{0,6}Published\b/i], ['Genie Agent', /Genie Agent\W{0,6}Live\b/i], ['Alert', /Alert\W{0,6}(?:OK\b|Triggered\b|Not checked yet)/]].filter(([n]) => !asked || asked.has(n)).filter(([, re]) => !re.test(text)).map(([n]) => n);
  // Quote what the page shows beside each missing label, so a FAIL says whether the asset is absent or in another state.
  const seen = (n) => { const i = text.toLowerCase().indexOf(n.toLowerCase()); return i < 0 ? 'absent' : `"${text.slice(i, i + 60)}"`; };
  if (missing.length) return { rag: 'FAIL', cause: `not green: ${missing.join(', ')}`, seen: missing.map((n) => `${n} seen: ${seen(n)}`).join('; ') };
  return { rag: 'PASS' };
}

// REQ-1398: R01 passes on the Open App link; with no link, only on a ready MVP whose header delivers no App and whose delivered assets are all green (REQ-1197).
export function mvpOffered({ body = '', href = '' }) {
  if (href) return { rag: 'PASS' };
  const text = body.replace(/\s+/g, ' ');
  if (!/MVP READY/.test(text) && !/\b[1-9]\d* of \d+ MVPs? ready/i.test(text)) return { rag: 'FAIL', cause: 'no Open App link and the MVP is not ready' };
  const asked = deliveredAssets(text);
  if (!asked || !asked.size || asked.has('App')) return { rag: 'FAIL', cause: `no Open App link though the MVP delivers ${asked && asked.size ? [...asked].join(', ') : 'an App (no delivered line)'}` };
  return mvpAssetsGreen({ body });
}

// B01 (REQ-E2E-01): the Review list offers Build MVP (or Rebuild MVP) on a fresh use case. A named use case walked with --no-start may already be built or building, so its row offers Open MVP or Building.
export function mvpListRow({ labels = [], named = false, noStart = false }) {
  if (labels.some((l) => /^(Re)?build MVP/i.test(l))) return { rag: 'PASS' };
  if (named && noStart && labels.some((l) => /^(Open MVP|Building)/i.test(l))) return { rag: 'PASS', alreadyBuilt: true };
  return { rag: 'FAIL', cause: 'no Build MVP button on the list' };
}

// REQ-528b: the person never picks the App's storage. `steps` is what each wizard step showed: its radio/checkbox names and its text.
// The storage step (APP_STORAGE_LABEL) must offer no storage choice, and some step must say which storage Inspire decided (Lakebase, else Delta, with the reason).
// The warehouse row sits in the Look step; the decided-storage line is the "App storage" row of the Build step summary (appStorageText).
const STORAGE_STEP_TITLE = /SQL warehouse for the App|App storage/;
const STORAGE_CHOICE = /lakebase|delta|stor(?:age|es?)\b|fast pages/i;
const STORAGE_DECIDED = /Fast pages \(Lakebase\)|Delta, because|Delta tables \(|Inspire decides/;
export function mvpStorageStep({ steps = [] }) {
  const step = steps.find((s) => STORAGE_STEP_TITLE.test(s.text));
  if (!step) return { rag: 'FAIL', cause: 'storage step not reached: no step titled "SQL warehouse for the App" or showing an "App storage" row' };
  const choice = steps.flatMap((s) => s.radios).filter((n) => STORAGE_CHOICE.test(n));
  if (choice.length) return { rag: 'FAIL', cause: `storage choice offered: ${choice.join(', ')}` };
  const line = steps.map((s) => STORAGE_DECIDED.exec(s.text)).find(Boolean);
  if (!line) return { rag: 'FAIL', cause: 'no line says which storage Inspire decided' };
  return { rag: 'PASS', decided: line[0] };
}

// M02: a Monitor wait that landed on the workspace sign-in page (bearer token expired) can never read a job line; stop at once instead of polling for 95 min.
// B02: a bare --alert-email parses to true; never type "true" into the recipient box (invalid address, Next stays disabled).
export function alertRecipient(v) { return typeof v === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? v : 'walk-alert@example.com'; }
// B02: the wizard shows "Loading the steps" until its use case arrives (it retries by itself); that is a wait, not a missing Next button.
export function startBlockedReason({ disabled = false, alerts = [] }) {
  if (!disabled) return '';
  return alerts.map((t) => String(t || '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ').slice(0, 400) || 'the build button stayed disabled and the wizard named no reason';
}
export const ADD_VIBE_LABEL = /^\s*add( a)? (vibe|ask|feature|change)s?\s*$|^\s*\+\s*add\s*$/i;
export function verdict1635({ buttons = [], typed = '', posts = [] }) {
  const adds = buttons.map((b) => String(b || '').trim()).filter((b) => ADD_VIBE_LABEL.test(b));
  const sent = posts.filter((p) => typed && String(p.body || '').includes(typed));
  const ok = !adds.length && sent.length > 0;
  const why = adds.length ? `the vibe dialog still shows ${adds.map((b) => `"${b}"`).join(', ')}` : sent.length ? `no Add vibe button among ${buttons.length} dialog buttons; Rebuild sent the typed text to ${sent.map((p) => p.url.replace(/\?.*$/, '')).join(', ')}` : `no request after Rebuild carried the typed text (${posts.length} requests seen)`;
  return { ok, evidence: why };
}
export function verdict1640({ selfOpened = [], steps = [], reachedStart = false, cleared = [], choice = '' }) {
  const ok = !selfOpened.length && reachedStart;
  const why = selfOpened.length ? `the use case details drawer opened by itself after Next on ${selfOpened.map((s) => `"${s}"`).join(', ')}` : reachedStart ? `Next moved through ${steps.length} steps (${steps.map((x) => `"${x}"`).join(', ')}) to the build button with no drawer opening` : `Next did not reach the build button after ${steps.length} steps`;
  const said = choice ? `with How to build "${choice}", ${why}` : why;
  return { ok, evidence: cleared.length ? `${said}; before Next the walk left ${cleared.join(', ')}` : said };
}
export function wizardLoading(text = '') { return /Loading the steps|Loading the use case/.test(text); }
export async function presentWithin(locator, tries = 30, pause = async () => {}) {
  for (let i = 0; i < tries; i++) { if (await locator.count()) return true; await pause(); }
  return false;
}
export function signedOut(url = '') { return /\/login\.html|\/oidc\/oauth2\//.test(url); }
// M02: the Monitor job line of a Discover run that ended well ("Finished" is what the Monitor shows; "Succeeded"/"Terminated" are the job states).
export function discoverEndedWell(jobLine = '') { return /Finished|Succe|Terminated/i.test(jobLine) && !/Fail|Error|Cancel/i.test(jobLine); }

// REQ-179/197/210 read-only verdicts on a built MVP (walkreq_mvp.mjs).
const WAITING_FOR_DATA = /waiting for access to its data|numbers and records stay empty/i;
export const reqMvpVerdict = {
  ready: (s) => { const r = /(\d+) of \d+ MVPs? ready/i.exec(s.body || ''); return r && Number(r[1]) && s.href ? { rag: 'PASS' } : { rag: 'FAIL', cause: `Build page: ready="${r ? r[0] : 'absent'}", Open App link ${s.href ? 'present' : 'absent'}` }; },
  served: (body = '') => {
    const w = WAITING_FOR_DATA.exec(body);
    if (w) return { rag: 'FAIL', cause: `App shows "${w[0]}"` };
    if (!/\d/.test(body) || body.replace(/\s+/g, ' ').trim().length < 80) return { rag: 'FAIL', cause: `App shows no data (${body.length} chars)` };
    return { rag: 'PASS' };
  },
  names: (page = '', href = '', app = '') => {
    if (/-v\d\b/.test(href)) return { rag: 'FAIL', cause: `App URL carries a version suffix: ${href.replace(/-\d{10,}.*/, '')}` };
    const c = /__candidate\b/.exec(`${page} ${app}`);
    return c ? { rag: 'FAIL', cause: 'page names a __candidate view' } : { rag: 'PASS' };
  },
};
// REQ-192: a published MVP reaches the wizard through "Add or change features", then the drawer's "Open all settings" (the "Change choices" button only exists on a failed build).
export const REBUILD_ENTRY = { features: /Add or change features/, settings: /Open all settings/ };

// REQ-214: the vibe scoreboard tells the truth both ways. The vibe asked for a bar chart and a filter; each ask must be listed, and listed done exactly when the published App serves it.
export const checksFromRequirements = (rows = []) => rows.map((r) => ({ ask: String(r.ask || ''), done: r.state === 'met' }));
export function vibeScoreboardVerdict({ checks = [], served = {} }) {
  const parts = [['chart', /chart/i], ['filter', /filter/i]];
  const bad = [];
  for (const [key, re] of parts) {
    const hit = checks.filter((c) => re.test(c.ask));
    if (hit.length !== 1) { bad.push(`${key} ask listed ${hit.length} times (want 1)`); continue; }
    if (Boolean(hit[0].done) !== Boolean(served[key])) bad.push(`${key} listed ${hit[0].done ? 'done' : 'unmet'} but the App ${served[key] ? 'serves' : 'does not serve'} it`);
  }
  return bad.length ? { rag: 'FAIL', cause: bad.join('; ') } : { rag: 'PASS' };
}

// c119b1: a walk whose rows include a FAIL exits nonzero, so the job and its watcher see red (walk 630019816050904 said rc=0 with B01-B06 all FAIL).
export const walkExitCode = (rows = []) => (rows.length === 0 || rows.some((r) => r.rag === 'FAIL') ? 1 : 0);

export function verdictAppWalk(pages = []) {
  if (!pages.length) return { state: 'FAIL', evidence: 'the generated App lists no page' };
  const bad = pages.map((p) => (p.status >= 400 || !p.status ? `"${p.id}" HTTP ${p.status || 'none'}` : !p.dataChars ? `"${p.id}" has no data` : p.errors?.length ? `"${p.id}" shows error "${p.errors[0]}"` : '')).filter(Boolean);
  return { state: bad.length ? 'FAIL' : 'PASS', evidence: `${pages.length - bad.length} of ${pages.length} pages loaded with data and no error${bad.length ? `; failing: ${bad.join('; ')}` : ''}` };
}
