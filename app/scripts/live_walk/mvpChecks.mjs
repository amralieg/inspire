// Pure verdicts for the Open MVP page rows B05 and B06 (REQ-E2E-01), kept apart from the browser so fixtures can pin them.
// Input is text read from the page: `summary` is the "Build summary" region, `body` the whole page, `alerts` the role=alert texts.
// Build warnings ("Notebook: No data yet ...") are legitimate content on a built page, so they are never matched as an empty shell.
const SUMMARY_EMPTY = /No MVP started yet|Loading the build|building now/i;
const SUMMARY_READY = /(\d+) of \d+ MVPs? ready/i;
const ALERT_BAD = /Build failed|The request failed/i;
// Asset state labels the Build page shows in error tone (frontend/src/lib/implementControl.js).
const ASSET_BAD = /Compute failed|Cannot read|In the trash|Check failed|Runs unknown|App (?:crashed|error|failed)/i;

export function mvpPageData({ summary = '', alerts = [] }) {
  if (!summary.trim()) return { rag: 'FAIL', cause: 'empty shell: no Build summary on the page' };
  const bad = ALERT_BAD.exec(alerts.join(' / '));
  if (bad) return { rag: 'FAIL', cause: `page alert shows "${bad[0]}"` };
  const ready = SUMMARY_READY.exec(summary);
  if (SUMMARY_EMPTY.test(summary) || !ready) return { rag: 'FAIL', cause: `empty shell: Build summary reads "${summary.replace(/\s+/g, ' ').slice(0, 80)}"` };
  if (!Number(ready[1])) return { rag: 'FAIL', cause: `no MVP ready: "${ready[0]}"` };
  return { rag: 'PASS' };
}

// E2E-01 spec (app/docs/requirements/ledger.md): "run MVP -> App/dashboard/Genie/alert green". Green = App Running, Dashboard Published, Genie Agent Live, an Alert present and OK, Triggered or Not checked yet, no asset in an error state.
export function mvpAssetsGreen({ body = '' }) {
  const text = body.replace(/\s+/g, ' ');
  const bad = ASSET_BAD.exec(text);
  if (bad) return { rag: 'FAIL', cause: `asset in error state: "${bad[0]}"` };
  const missing = [['App', /App\W{0,6}Running\b/i], ['Dashboard', /Dashboard\W{0,6}Published\b/i], ['Genie Agent', /Genie Agent\W{0,6}Live\b/i], ['Alert', /Alert\W{0,6}(?:OK\b|Triggered\b|Not checked yet)/]].filter(([, re]) => !re.test(text)).map(([n]) => n);
  // Quote what the page shows beside each missing label, so a FAIL says whether the asset is absent or in another state.
  const seen = (n) => { const i = text.toLowerCase().indexOf(n.toLowerCase()); return i < 0 ? 'absent' : `"${text.slice(i, i + 60)}"`; };
  if (missing.length) return { rag: 'FAIL', cause: `not green: ${missing.join(', ')}`, seen: missing.map((n) => `${n} seen: ${seen(n)}`).join('; ') };
  return { rag: 'PASS' };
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

// B01 (REQ-E2E-01): the Review list offers a Build MVP button, or for a use case an earlier run already built, Open MVP or Rebuild MVP; Building means a build is running.
export function mvpListState({ build = 0, open = 0, building = 0 }) {
  if (build) return { rag: 'PASS', state: 'build' };
  if (open) return { rag: 'PASS', state: 'built', note: 'rows already built offer Open MVP' };
  if (building) return { rag: 'PASS', state: 'building' };
  return { rag: 'FAIL', cause: 'no Build MVP, Open MVP or Building button on the list' };
}
