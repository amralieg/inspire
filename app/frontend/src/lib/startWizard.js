// c33 (REQ-577, REQ-578, REQ-579): the shared contract of the Start New Discovery wizard. Lane A (shell), lane B (Find suitable data for me, Plan)
// and lane C (Match) all import from here. No lane edits this file; a change goes through the coordinator.
//
// The draft: one object the shell owns and every step reads and patches with setDraft(patch | (draft) => patch).
//   path            'discover' | 'match'                       (step 1)
//   businessName    string                                     (Business, or Your use cases on the match path)
//   profileId       string                                     (Load a saved profile; '' for none)
//   dataChoice      'find' | 'choose'                          (Data step; 'find' is the default)
//   catalogs        string[]                                   (Data step, find path: catalogs only)
//   plan            null | Plan                                (lane B, Plan step)
//   useCases        [{ input_no, name, description }]          (lane C, Your use cases; input_no starts at 1)
//   useCaseSource   'paste' | 'upload' | 'run'                 (lane C)
//   (REQ-579: the match itself is a run. The wizard's Match path ends at Review and start, which launches it; the Monitor shows each use case's
//    match progress (components/match/MatchMonitorBoxes.jsx) and the Review tab holds the per-piece review and Accept (MatchResultsPanel.jsx).)
//
// Plan (lane B, POST /api/inspire/plan/sort answer):
//   { catalogs: string[], read_tables: number,
//     runs: [{ run_no, name, why, tables: [{ table, why }] }],              at most PLAN_RUN_MAX tables in each run, run_no in run order
//     left_out: [{ reason, label, count, example, tables: string[] }] }
// Report (lane C, report_json of <inspire_db>.__inspire_match, written by the agent; read on the Monitor and Review tabs):
//   { input_no, name, verdict: 'full'|'partial'|'none', confidence: 0-100,
//     pieces: [{ piece_no, requirement, status: 'matched'|'partial'|'missing', confidence,
//                evidence: [{ table, columns: string[], why }], gap, known_data_option: { table, columns, why } | null }] }
//
// Step components (lane B and C) take these props:
//   draft, setDraft, settings, apiFetch,
//   onReady(boolean)        Next is on only after the step calls onReady(true)
//   registerStart(fn|null)  final steps only: fn() => Promise<{ sessionId, runId, warnings? }>; the shell's Start button awaits it
//   launchParams()          the notebook params the Settings step holds now (LaunchPage state): 02_..13_, 16_ and 11_generation_path; on the
//                           choose and match paths also 01_uc_metadata and 04_table_election from the Data step picker (the find path's
//                           tables come from the plan, never from these params)
//   onEditStep(stepId)      jump back to a step (review screens)
// Each step component's root element carries data-wiz-step="<step id>".

export const WIZ_TITLE = 'Start New Discovery';
export const WIZ_TITLE_MATCH = 'Start New Discovery: match use cases';
export const START_NEW_DISCOVERY = 'Start New Discovery';

export const PATH_DISCOVER = 'discover';
export const PATH_MATCH = 'match';
export const PATH_TEXT = {
  [PATH_DISCOVER]: 'Discover use cases from data',
  [PATH_MATCH]: 'Match use cases to existing data',
};

/** Show guidance when explicit table selection exceeds this count (Data step bar and LaunchPage). */
export const TABLE_SELECTION_WARN_THRESHOLD = 10;
export const DATA_FIND = 'find';
export const DATA_CHOOSE = 'choose';
export const DATA_TEXT = {
  [DATA_FIND]: 'Find suitable data for me',
  [DATA_CHOOSE]: "I'll choose it myself",
};

// REQ-578: the Data step advises production catalogs only, on both paths.
export const PRODUCTION_CATALOG_ADVICE = 'Pick production catalogs only. Dev, test and sandbox copies give weaker use cases and weaker matches.';
export const NO_DATA_ROWS_NOTE = 'go/inspire reads table names, columns and comments. It reads no data rows.';

export const STEP = {
  start: { id: 'start', label: 'Start', heading: 'Your business' },
  path: { id: 'path', label: 'Path', heading: 'What would you like to do?' },
  usecases: { id: 'usecases', label: 'Your use cases', heading: 'Your use cases' },
  data: { id: 'data', label: 'Data', heading: 'Data: which data should go/inspire use?' },
  tree: { id: 'tree', label: 'Classify', heading: 'Classify: what should go/inspire leave out?' },
  links: { id: 'links', label: 'Links', heading: 'Links between your tables' },
  filters: { id: 'filters', label: 'Filters', heading: 'Filters: focus on part of your data' },
  domains: { id: 'domains', label: 'Domains', heading: 'Domains go/inspire proposes' },
  review: { id: 'review', label: 'Review & start', heading: 'Review and start' },
};

// REQ-587 W2: the two ways to get data. DATA_FIND leads to the guided steps, DATA_CHOOSE is the earlier picker flow.
export const findScope = (picked, accessible) => {
  const open = new Set(accessible || []);
  const own = (picked || []).filter((c) => open.has(c));
  return own.length ? own : [...open];
};
export const KIND_TEXT = { [DATA_FIND]: 'Let go/inspire find suitable data', [DATA_CHOOSE]: 'Let me choose' };
export const KIND_HINT = {
  [DATA_FIND]: 'go/inspire starts from your whole Unity Catalog, classifies it and plans the runs.',
  [DATA_CHOOSE]: 'Pick the catalogs, schemas or tables yourself.',
};
export const SCOPE_NOTE = 'go/inspire reads names and comments only, not data rows.';
// W3: the counts line of the scope, "3 catalogs, 33 schemas, 2,130 tables". `included` is null for the whole Unity Catalog.
export function scopeCountsText(catalogs, included) {
  const rows = (catalogs || []).filter((c) => !included || included.includes(c.name));
  const sum = (key) => rows.reduce((n, c) => n + (Number(c[key]) || 0), 0).toLocaleString('en-US');
  return `${rows.length} ${rows.length === 1 ? 'catalog' : 'catalogs'}, ${sum('schemas')} schemas, ${sum('tables')} tables`;
}
// W5/W6 input: the tables the W4 tree leaves in. `result` is the classifier answer (POST scope/classify, catalogs > schemas > tables, each node
// { fqn, level, children }); `tree` is draft.tree, the G2 exclusions [{ node }]. A table is out when its node or any parent above it is excluded.
export function tablesIn(result, tree) {
  const out = new Set((Array.isArray(tree) ? tree : []).map((x) => x && x.node).filter(Boolean));
  const tables = [];
  const go = (list, parentOut) => (list || []).forEach((n) => {
    const gone = parentOut || out.has(n.fqn);
    if (n.level === 'table') { if (!gone) tables.push({ name: n.fqn, comment: n.comment || '' }); return; }
    go(n.children, gone);
  });
  go(result && result.catalogs, false);
  return tables;
}
// W4-W7 steps are loaded by name; a missing file shows this line and never blocks Next.
export const COMING_TEXT = 'This step is coming in this build.';

// REQ-606: the same seven steps from step 1 on both data choices (the choice lives inside Data); Match adds its use cases after Start.
export function stepsOf(path) {
  const rest = [STEP.data, STEP.tree, STEP.links, STEP.filters, STEP.domains, STEP.review];
  return path === PATH_MATCH ? [STEP.start, STEP.path, STEP.usecases, ...rest] : [STEP.start, STEP.path, ...rest];
}

// REQ-603: the Links read starts by itself once Classify has left more than one table in, so the Links step is mounted (hidden) from then on, on both data choices.
export const linksMounted = (stepId, tables) => stepId === 'links' || (Array.isArray(tables) && tables.length > 1);

// RC7W-W1a-02: "Choose catalogs" starts with none ticked (null means the whole Unity Catalog, which ticks all).
// REQ-AUD-04: Leave them out drops table-level picks the person cannot read and remembers the names (a catalog or schema pick stays; the Runs step leaves unreadable tables out of every run).
// C38 d02_5: the picks a person can use: nothing under a catalog the person cannot read.
export const usableChosen = (chosen, locked) => (chosen || []).filter((n) => !(locked || []).includes(n.split('.')[0]));
export const leaveOut = (draft, tables) => ({ chosen: (draft?.chosen || []).filter((n) => !tables.includes(n)), leftOut: [...new Set([...(draft?.leftOut || []), ...tables])] });
export const scopePicksOnChoose = (included) => (Array.isArray(included) ? included : []);
// RC7W-W1a-04: advisory, Next stays on.
export const smallDomainsHint = (names, below) => {
  const one = names.length === 1;
  return `${names.join(', ')} ${one ? 'has' : 'have'} fewer than ${below} tables. You can merge ${one ? 'it' : 'them'} into the closest domain, or continue as ${one ? 'it is' : 'they are'}.`;
};

// Runs hold at most 25 tables each (LaunchPage TABLE_SELECTION_IDEAL_MAX); more tables mean more runs.
export const PLAN_RUN_MAX = 25;
// Each plan run's business name: "business: run name", so the runs list on Start stays readable.
export const planRunName = (business, run) => `${String(business || '').trim()}: ${String(run || '').trim()}`;
export const TABLE_ELECTION_BY_PLAN = 'Set by your plan';
// The Plan step's progress lines while POST plan/sort runs, in this order.
export const PLAN_STAGES = ['Reading your catalogs', 'Reading table names, columns and comments', 'Grouping tables by business area',
  'Ordering the runs', 'Writing your plan'];
export const planFinding = (business) => `Finding the right data for ${String(business || '').trim()}`;

export const OPERATION_DISCOVER = 'Discover Use Cases';
export const OPERATION_MATCH = 'Match Use Cases';
export const MATCH_PHASE_PARAM = '19_match_phase';
export const MATCH_PHASES = ['match', 'accept'];
// A piece is matched at this confidence or more (agent contract).
export const MATCHED_CONFIDENCE_MIN = 80;
export const MATCH_DECISIONS = ['keep', 'drop', 'use_known_data'];
export const MATCH_INPUT_MAX = 50;
export const VERDICT_TEXT = { full: 'Full match', partial: 'Partial match', none: 'No match' };
export const PIECE_STATUS_TEXT = { matched: 'Matched', partial: 'Partial', missing: 'Missing' };
export const DECISION_TEXT = { keep: 'Keep as a gap', drop: 'Drop this requirement', use_known_data: 'Use known data' };
// REQ-579: the status each use case box shows on the Monitor of a Match run. The boxes come from __inspire_match_input (GET match/result inputs);
// the status comes from the run's __inspire_step rows (agent 01 shape), latest result_json.event_at per input wins:
//   stage_name 'Match Use Cases', step_name 'Match <input_no>'; sub_step 'Started' -> result_json.status 'matching';
//   'Complete' -> 'matched' | 'partly matched' | 'not matched' (+ verdict, confidence); 'Error' -> 'not matched' (+ error).
//   An input with no step row yet is 'waiting'. The Accept phase writes step_name 'Accept' with result_json { accepted, dropped_inputs }.
export const MATCH_STAGE = 'Match Use Cases';
export const matchStepName = (inputNo) => `Match ${inputNo}`;
export const MATCH_PROGRESS = ['waiting', 'matching', 'matched', 'partly matched', 'not matched'];
export const MATCH_PROGRESS_TEXT = { waiting: 'Waiting', matching: 'Matching', matched: 'Matched', 'partly matched': 'Partly matched', 'not matched': 'Not matched' };
export const MATCH_REVIEW_TITLE = 'How your use cases match your data';
export const MATCH_DROPPED_TITLE = 'Dropped from this use case';
export const MATCH_ACCEPT = 'Accept and create use cases';
// C36-W2-02: what the Review shows after Accept. `match.accepted` is { run_id, state, use_cases } (or the per-input verdict list once the Accept step has written it); `local` is the run this page just started.
export function acceptView(match, local) {
  const a = match && match.accepted;
  const n = Array.isArray(a) && a.length ? a.filter((i) => i.verdict !== 'none').length : null;
  if (!local && n == null) return { showAccept: true, text: '' };
  return { showAccept: false, text: `Accepted.${local ? ` Run ${local.run_id} is ${local.state || 'running'}.` : ''}${n == null ? '' : ` ${n} use cases created.`}` };
}

export const ROUTES = {
  planSort: '/api/inspire/plan/sort',
  planStart: '/api/inspire/plan/start',
  planAdvance: '/api/inspire/plan/advance',
  matchStart: '/api/inspire/match/start',
  matchResult: '/api/inspire/match/result',
  matchDecision: '/api/inspire/match/decision',
  matchAccept: '/api/inspire/match/accept',
};

// RC0-2-03: a plan can start only with a run ticked; an empty plan has nothing to start.
export const planStartable = (runPlan) => Boolean(runPlan && Array.isArray(runPlan.runs) && !runPlan.held && runPlan.runs.some((r) => r.selected));

// P6: every run of the plan goes to the plan store with its Run Now flag; the unticked ones are saved as deferred.
export const launchRunsOf = (runPlan) => (runPlan && Array.isArray(runPlan.runs) ? runPlan.runs : []).map((r) => ({ selected: r.selected !== false, plan: r.plan }));
