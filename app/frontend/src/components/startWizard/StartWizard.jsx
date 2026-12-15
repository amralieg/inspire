// REQ-577, REQ-578: the Start New Discovery wizard shell. A modal with step pills, Next and Back, and the steps of lib/startWizard.js stepsOf().
// One LaunchPage stays mounted for the whole wizard and draws the form part of each step (business, picker, goals, settings) into the
// step's slot, so what the person typed survives Back and Next. Lane B (Find, Plan) and lane C (Match) steps are separate components.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HardDrive, FileText, Filter, Layers, ListChecks, Loader2, Network, Play, Rocket, Sparkles, Split, X } from 'lucide-react';
import ModalDialog from '../ModalDialog';
import BusyNote, { Elapsed, ProgressBar, useServerCount } from '../BusyNote';
import Button from '../ui/Button';
import LaunchPage from '../../pages/LaunchPage';
import DataStep, { AccessNote } from './DataStep';
import { scopeCounts } from './ScopeStep';
import { createLimiter, memoListing, queuedListing } from '../../lib/listQueue';
import AdvancedStep from './AdvancedStep';
import MatchUseCasesStep from './MatchUseCasesStep';
import { newSessionId } from '../../lib/runState';
import { askRunCheck } from '../../lib/runCheckAsk';
import { raisePermissions } from '../../lib/permissionBus';
import { parseApiErrorMessage } from '../../lib/ucPermissionErrors';
import {
  COMING_TEXT, launchRunsOf, planStartable, DATA_CHOOSE, DATA_FIND, OPERATION_MATCH, PATH_DISCOVER, PATH_MATCH, PATH_TEXT, STEP, WIZ_TITLE, WIZ_TITLE_MATCH, stepsOf, tablesIn, usableChosen, leaveOut,
} from '../../lib/startWizard';
import { PlainMessage } from '../TechnicalDetails';
import { plural } from '../../lib/plural';
import { footerText } from '../../lib/runPlanner';
import { WIZ_STAMP, clearWizardDraft, pickDraft, readWizardDraft, resumeStep, wizDraftKey, wizStore, writeWizardDraft } from '../../lib/wizardDraft';

const KNOWN_USERS = new Map(); // host -> the username /api/me named
const NO_PICKS = [];
const EMPTY_DRAFT = { path: '', businessName: '', profileId: '', dataChoice: DATA_FIND, catalogs: [], scopeCatalogs: null, advancedTab: 'goals', plan: null, joins: [], useCases: [], useCaseSource: 'paste' };

// REQ-587 W4-W7 are other lanes' components, loaded by these exact names. A glob only lists the files that exist, so a missing one shows
// "coming in this build" and the build still runs. The props are { draft, setDraft } plus the shell's step props.
const GUIDED_FILES = import.meta.glob(['./ClassifyTreeStep.jsx', './LinksStep.jsx', './DomainsStep.jsx', './RunsPlanStep.jsx']);
const GUIDED_FILE = { tree: './ClassifyTreeStep.jsx', links: './LinksStep.jsx', domains: './DomainsStep.jsx', runs: './RunsPlanStep.jsx' };
// The run plan client is d6's file; the page reads a test double from window first.
const RUN_PLAN_CLIENT = import.meta.glob('../../lib/runPlanClient.js');
// Lane d7: assigns the tables and the domain to each use case the person brought (Match). Skipped while the file is missing.
const ASSIGN_USE_CASES = import.meta.glob('../../lib/assignUseCases.js');
async function planClient() {
  if (typeof window !== 'undefined' && window.__INSPIRE_RUN_PLAN_CLIENT__) return window.__INSPIRE_RUN_PLAN_CLIENT__;
  const load = Object.values(RUN_PLAN_CLIENT)[0];
  if (!load) throw new Error('This build cannot start a plan yet.');
  return load();
}

function GuidedStep({ id, props }) {
  const load = GUIDED_FILES[GUIDED_FILE[id]];
  const [Loaded, setLoaded] = useState(null);
  useEffect(() => {
    let live = true;
    if (load) load().then((mod) => { if (live && mod.default) setLoaded(() => mod.default); }).catch(() => {});
    return () => { live = false; };
  }, [load]);
  // RunsPlanStep marks itself runsPlan; the shell keeps the step id (runs) on a wrapper so both names find it.
  if (Loaded) return id === 'runs' ? <div data-wiz-step="runs"><Loaded {...props} /></div> : <Loaded {...props} />;
  return (
    <section data-wiz-step={id} className="space-y-4">
      {load ? <BusyNote text="Loading this step" className="text-sm text-text-secondary" /> : <p className="text-sm text-text-secondary">{COMING_TEXT}</p>}
    </section>
  );
}

// GI-5 (REQ-626): one icon per step, on its pill and its heading.
const STEP_ICON = { start: Rocket, path: Sparkles, usecases: FileText, data: HardDrive, tree: Split, links: Network, filters: Filter, domains: Layers, review: ListChecks };
const StepIcon = ({ id, size }) => { const Icon = STEP_ICON[id] || Sparkles; return <Icon size={size} aria-hidden className="shrink-0" />; };

function Pills({ steps, index }) {
  return (
    <ol aria-label="Steps" className="flex flex-wrap items-center gap-x-1 gap-y-1 text-xs">
      {steps.map((item, i) => (
        <li key={item.id} aria-current={i === index ? 'step' : undefined}
          className={`shrink-0 whitespace-nowrap rounded-full ${i === index ? 'bg-db-red-50 text-db-red-fg font-semibold' : i < index ? 'text-text-primary' : 'text-text-tertiary'}`}>
          <span className="inline-flex items-center gap-1 px-1 py-1"><StepIcon id={item.id} size={14} />{i + 1}. {item.label}</span>
        </li>
      ))}
    </ol>
  );
}

// REQ-606: the fixed header (title, Close, stepper, heading) sits outside the scrolling body.
function WizHeader({ titleId, title, onClose, steps, index, heading, stepId }) {
  return (
    <div className="shrink-0 space-y-3 border-b border-border px-5 pt-5 pb-3">
      <div className="flex items-start gap-3">
        <h2 id={titleId} className="min-w-0 flex-1 text-base font-bold text-text-primary">{title}</h2>
        <button data-variant="secondary" type="button" onClick={onClose} aria-label="Close" title="Close (Esc)" className="shrink-0 rounded-md p-1.5 text-text-secondary hover:bg-bg-subtle"><X size={16} /></button>
      </div>
      <Pills steps={steps} index={index} />
      <h3 data-wiz-heading="" className="flex items-center gap-2 text-base font-bold text-text-primary"><StepIcon id={stepId} size={16} />{heading}</h3>
    </div>
  );
}

function StartStep({ onNoData, setSlot }) {
  return (
    <section data-wiz-step="start" className="space-y-4">
      <div ref={setSlot} />
      {onNoData && (
        <p>
          <button data-variant="secondary" type="button" data-wiz-no-data="" onClick={onNoData} className="inline-flex min-h-6 items-center text-sm font-semibold text-db-red-fg underline">Try it on sample tables</button>
        </p>
      )}
    </section>
  );
}

function PathStep({ draft, setDraft }) {
  return (
    <section data-wiz-step="path" className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[PATH_DISCOVER, PATH_MATCH].map((id) => (
          <button data-variant="secondary" key={id} type="button" data-wiz-path={id} aria-pressed={draft.path === id} onClick={() => setDraft({ path: id, dataChoice: id === PATH_MATCH ? DATA_CHOOSE : DATA_FIND })}
            className={`rounded-lg border p-4 text-start transition-smooth glow-focus ${draft.path === id ? 'border-db-red/40 bg-db-red-50' : 'border-border bg-surface hover:border-border-strong'}`}>
            {id === PATH_DISCOVER ? <Sparkles size={20} aria-hidden className="mb-2 text-db-red-fg" /> : <ListChecks size={20} aria-hidden className="mb-2 text-db-red-fg" />}
            <span className="block text-sm font-semibold text-text-primary">{PATH_TEXT[id]}</span>
            <span className="mt-1 block text-xs text-text-secondary">
              {id === PATH_DISCOVER ? 'go/inspire reads your data and proposes the use cases it supports.' : 'Bring the use cases you have and see how well your data supports each one.'}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

// RC3-W2b-06: the run check the launch makes, asked before Start so a warning (for example tables the App cannot read) shows while the person can still change the data.
function useRunCheck(apiFetch, warehouseId, launchParams, on, entry = '') {
  const [lines, setLines] = useState([]);
  const [unreadable, setUnreadable] = useState([]);
  const [pending, setPending] = useState([]); // REQ-C47-WALK-B4: the backend answers 200 with `pending` when the check outlasts its bound; that is not "ready"
  const [again, setAgain] = useState(0);
  const body = on ? JSON.stringify({ params: launchParams(), warehouse_id: warehouseId }) : '';
  useEffect(() => {
    let live = true;
    setLines([]);
    setUnreadable([]);
    setPending([]);
    const ctl = new AbortController(); // REQ-803: a burst of ticks asks once (debounced) and a newer ask or leaving the step aborts the one in flight
    const show = (c, msg) => { if (live) { setPending(Array.isArray(c?.pending) ? c.pending : []); setUnreadable(Array.isArray(c?.unreadable_all) ? c.unreadable_all : Array.isArray(c?.unreadable) ? c.unreadable : []); setLines([msg ?? c?.error, ...(Array.isArray(c?.warnings) ? c.warnings : [])].filter((x) => typeof x === 'string' && x)); } };
    const timer = body ? setTimeout(() => askRunCheck(apiFetch, body, { signal: ctl.signal, onPending: (c) => show(c) }).then((c) => show(c)).catch((e) => { if (e?.name === 'AbortError') return; if (live) raisePermissions(e?.body?.permissions); show(e?.body, e?.body?.error || e?.message); }), 300) : 0; // REQ-825: the 403 that names the tables the App cannot read arrives as a throw; ISS-C85-02 REQ-406: its grants open the Permission Required dialog, as the launch's own check does (LaunchPage)
    return () => { live = false; clearTimeout(timer); ctl.abort(); };
  }, [apiFetch, body, entry, again]); // REQ-AUD-04: asked again on entering each step
  return { lines, unreadable, pending, retry: () => setAgain((n) => n + 1) };
}

function CheckLines({ lines }) {
  return lines.map((t) => <PlainMessage key={t} text={t} role="status" data-wiz-check="" className="whitespace-pre-line text-sm text-warning-fg" />);
}

// RC5-DIS-09: value cannot be measured on the built-in samples catalog; the how-to copies the tables into a catalog the person owns.
const SAMPLES_NOTICE = 'Value cannot be measured on the sample data. To measure it, copy the tables with CREATE TABLE ... AS SELECT into a catalog you own, then pick your copy.';
const inSamples = (picks) => (picks || []).some((n) => n === 'samples' || n.startsWith('samples.'));

// REQ-793: each schema's count is asked once (shared by every tick) and at most 6 at a time: 100 ticked schemas sent about 5,000 unbounded calls before.
const COUNT_LIMIT = createLimiter(6);
const TABLE_COUNTS = new Map();

// RC3-W2b-04: the table count of what was ticked: a table is one, a schema its own count, a catalog its count from the scope counts.
function useTableCount(apiFetch, warehouseId, picks) {
  const [count, setCount] = useState(null);
  const key = picks.join(',');
  useEffect(() => {
    let live = true;
    const wh = encodeURIComponent(warehouseId || '');
    const top = picks.filter((p) => !picks.some((o) => o !== p && p.startsWith(`${o}.`)));
    const one = (p) => {
      const [c, s, t] = p.split('.');
      if (t) return Promise.resolve(1);
      if (s) return memoListing(TABLE_COUNTS, `${c}.${s}|${wh}`, () => queuedListing(COUNT_LIMIT, () => apiFetch(`/api/tables/${encodeURIComponent(c)}/${encodeURIComponent(s)}?warehouse_id=${wh}`).then((d) => d.count ?? (d.tables || []).length)));
      // a catalog the scope counts do not list (the built-in samples, or no counts) is added up from its schemas
      return scopeCounts(apiFetch, warehouseId || '').then((d) => ((d.catalogs || []).find((x) => x.name === c) || {}).tables ?? NaN, () => NaN)
        .then((n) => (Number.isNaN(n) ? apiFetch(`/api/catalogs/${encodeURIComponent(c)}/schemas?warehouse_id=${wh}`).then((d) => Promise.all((d.schemas || []).map((x) => one(`${c}.${x.name}`)))).then((a) => a.reduce((x, y) => x + y, 0)) : n));
    };
    setCount(null);
    if (top.length) Promise.all(top.map((p) => one(p).catch(() => NaN))).then((n) => { if (live) setCount(n.some(Number.isNaN) ? null : n.reduce((a, b) => a + b, 0)); });
    return () => { live = false; };
  }, [apiFetch, warehouseId, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return count;
}

export default function StartWizard({ settings, update, apiFetch, onClose, onNoData, onLaunched }) {
  const [draft, setDraftState] = useState(EMPTY_DRAFT);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const setDraft = useCallback((patch) => setDraftState((d) => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch) })), []);
  const [index, setIndex] = useState(0);
  const catalogCache = useRef({});
  const [ready, setReady] = useState({});
  const [locked, setLocked] = useState([]); // catalogs the Data grid shows without access
  const [lp, setLp] = useState({ business: '', hasData: false, profileId: '', launching: false, launchError: '', launchNote: '', summary: {} });
  const [slot, setSlot] = useState(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState('');
  const [findId, setFindId] = useState(null);
  const findCount = useServerCount(settings, findId);
  const findProgress = findCount.total > 0 ? findCount : null;
  const api = useRef({});
  const startFn = useRef(null);
  const lpBusiness = useRef('');
  const lpCurrency = useRef('');
  const readyFns = useRef({});

  const steps = stepsOf(draft.path);
  const step = steps[Math.min(index, steps.length - 1)];
  // RC7W-W1a-03: the draft comes back once /api/me names the user, and is kept as the person goes; "Start over" and a successful start clear it.
  // The person /api/me named for this host stays known for the page's life, so a reopened wizard restores its draft at once, not after /api/me answers again.
  const [draftKey, setDraftKey] = useState(() => (KNOWN_USERS.has(settings.databricksHost) ? wizDraftKey({ host: settings.databricksHost, user: KNOWN_USERS.get(settings.databricksHost) }) : ''));
  const [draftBack, setDraftBack] = useState(false);
  const restored = useRef(false);
  useEffect(() => {
    const key = (user) => { KNOWN_USERS.set(settings.databricksHost, user); setDraftKey(wizDraftKey({ host: settings.databricksHost, user })); };
    apiFetch('/api/me', { raise: false }).then((me) => key(me?.person?.username || '')).catch(() => key(''));
  }, [apiFetch, settings.databricksHost]);
  // REQ-1234: until /api/me names the user the draft is kept under the no-user key, so a reload before it answers keeps what was typed; it folds into the user's key then.
  const earlyKey = wizDraftKey({ host: settings.databricksHost });
  useEffect(() => {
    if (!draftKey) {
      if (draft.path || draft.businessName) writeWizardDraft(earlyKey, { stamp: WIZ_STAMP, spec: pickDraft(draft), step: step.id }, wizStore());
      return;
    }
    if (!restored.current) {
      restored.current = true;
      const saved = !draftRef.current.path && (readWizardDraft(draftKey, WIZ_STAMP, wizStore()) || readWizardDraft(earlyKey, WIZ_STAMP, wizStore()));
      if (draftKey !== earlyKey) clearWizardDraft(earlyKey, wizStore());
      if (saved) {
        setDraft(saved.spec);
        setIndex(Math.max(0, stepsOf(saved.spec.path).findIndex((s) => s.id === resumeStep(saved.step))));
        setDraftBack(true);
        return;
      }
    }
    if (draft.path || draft.businessName) writeWizardDraft(draftKey, { stamp: WIZ_STAMP, spec: pickDraft(draft), step: step.id }, wizStore());
  }, [draftKey, earlyKey, draft, step.id, setDraft]);
  // REQ-1234: a reload that lands between a keystroke and the effect chain that stores it still keeps the latest draft.
  const stepRef = useRef(step.id);
  stepRef.current = step.id;
  useEffect(() => {
    const flush = () => { const d = draftRef.current; if (d.path || d.businessName) writeWizardDraft(draftKey || earlyKey, { stamp: WIZ_STAMP, spec: pickDraft(d), step: stepRef.current }, wizStore()); };
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, [draftKey, earlyKey]);
  // RC7W-W1b-07: Escape asks before closing a wizard with changes; the draft stays kept either way.
  const askLeave = () => { if ((draft.path || draft.businessName) && !window.confirm('Close the wizard? Your answers are kept, so you can pick up where you left off.')) return; onClose(); };
  const startOver = () => { clearWizardDraft(draftKey, wizStore()); setDraftState(EMPTY_DRAFT); setIndex(0); setDraftBack(false); };
  // REQ-587, REQ-600: the guided steps run on both Discover data choices and on Match; the launch options then leave out the two data keys they replace.
  const startN = launchRunsOf(draft.runPlan).filter((r) => r.selected).length;
  const findPath = draft.path === PATH_MATCH || (draft.path === PATH_DISCOVER && Boolean(draft.dataChoice));
  // Match: the use cases get their tables and domain when the person reaches the runs step. assignUseCases reads { ref, text } use cases and the
  // domains; the draft's use cases are numbered { input_no, name, description }, so each is sent under its number and the answer is merged back.
  const atRuns = draft.path === PATH_MATCH && step.id === 'review';
  useEffect(() => {
    const load = atRuns && Object.values(ASSIGN_USE_CASES)[0];
    if (!load) return undefined;
    let live = true;
    const d = draftRef.current;
    const refOf = (u) => String(u.ref ?? u.input_no);
    const sent = (d.useCases || []).map((u) => ({ ref: refOf(u), text: [u.name, u.description].filter(Boolean).join(': ') }));
    load().then((mod) => (mod.assignUseCases || mod.default)({ draft: { use_cases: sent, domains: d.domains }, settings })).then((out) => {
      if (!live) return;
      const byRef = new Map((Array.isArray(out) ? out : []).map((u) => [u.ref, u]));
      setDraft((cur) => ({ useCases: (cur.useCases || []).map((u) => { const a = byRef.get(refOf(u)); return a ? { ...u, domain: a.domain, tables: a.tables, reason: a.reason } : { ...u, tables: u.tables || [] }; }) })); // an unassigned case gets tables [] so the Runs step stops waiting
    }).catch(() => { if (live) setDraft((cur) => ({ useCases: (cur.useCases || []).map((u) => ({ ...u, tables: u.tables || [] })) })); });
    return () => { live = false; };
  }, [atRuns, setDraft]);

  // W5 and W6 read draft.tables: the tables the W4 tree leaves in, taken from the tree step's own classifier answer (no second request).
  // REQ-600: on the choose path the classifier reads the picked catalogs and the tables left in are those under a pick.
  const picks = draft.dataChoice === DATA_CHOOSE && Array.isArray(draft.chosen) ? draft.chosen : null;
  useEffect(() => {
    if (draft.treeResult && Array.isArray(draft.tree)) setDraft({ tables: tablesIn(draft.treeResult, draft.tree).filter((t) => !picks || picks.some((p) => t.name === p || t.name.startsWith(`${p}.`))) });
  }, [draft.treeResult, draft.tree, picks, setDraft]);

  const readyFor = useCallback((id) => {
    if (!readyFns.current[id]) {
      readyFns.current[id] = (value) => setReady((m) => (m[id] === Boolean(value) ? m : { ...m, [id]: Boolean(value) }));
    }
    return readyFns.current[id];
  }, []);
  const registerStart = useCallback((fn) => { startFn.current = fn; }, []);
  const onEditStep = useCallback((id) => {
    const at = stepsOf(draft.path).findIndex((s) => s.id === id);
    if (at >= 0) setIndex(at);
  }, [draft.path]);

  const onState = useCallback((s) => {
    setLp((prev) => (JSON.stringify(prev) === JSON.stringify(s) ? prev : s));
    if (s.business !== lpBusiness.current) {
      lpBusiness.current = s.business;
      setDraft({ businessName: s.business });
    }
    if (s.currency && s.currency !== lpCurrency.current) {
      lpCurrency.current = s.currency;
      setDraft({ currency: s.currency });
    }
    setDraft((d) => (d.profileId === s.profileId ? {} : { profileId: s.profileId }));
  }, [setDraft]);
  useEffect(() => {
    if (draft.businessName !== lpBusiness.current) api.current.setBusinessName?.(draft.businessName);
  }, [draft.businessName]);
  useEffect(() => {
    if (draft.currency && draft.currency !== lpCurrency.current) api.current.setCurrency?.(draft.currency);
  }, [draft.currency]);

  const launchParams = useCallback(() => (api.current.launchParams ? api.current.launchParams() : {}), []);
  // The choose and match paths take the scope from the Data step grid (draft.chosen); the find path reads scopeCatalogs.
  const found = useMemo(() => (draft.dataChoice !== DATA_CHOOSE && Array.isArray(draft.tables) ? draft.tables.map((t) => t.name) : undefined), [draft.dataChoice, draft.tables]);
  const wiz = { slot, findPath, api: api.current, onState, chosen: draft.dataChoice === DATA_CHOOSE ? draft.chosen || NO_PICKS : undefined,
    found, catalogCache };
  const lpStep = step.id === 'start' ? 'business' : step.id === 'filters' ? 'filters' : step.id === 'review' ? (draft.advancedTab === 'settings' ? 'settings' : 'goals') : 'hold';

  const count = useTableCount(apiFetch, settings.warehouseId, draft.dataChoice === DATA_CHOOSE && Array.isArray(draft.chosen) ? usableChosen(draft.chosen, locked) : []);
  // RC5-597-04: the one run check answers the Data step, so a catalog is never ticked as readable and then refused later.
  const checked = useRunCheck(apiFetch, settings.warehouseId, () => ({ ...launchParams(), '01_uc_metadata': (draft.chosen || []).join(',') }), draft.dataChoice === DATA_CHOOSE && Array.isArray(draft.chosen) && draft.chosen.length > 0 && steps.findIndex((x) => x.id === 'data') <= steps.indexOf(step) && steps.indexOf(step) >= 0, step.id); // REQ-AUD-04: from Data to Review, asked on entering each step
  const named = Boolean((draft.businessName || '').trim());
  const canNext = !checked.pending.length && (() => {
    switch (step.id) {
      case 'start': return named;
      case 'path': return Boolean(draft.path);
      case 'data': return ready.data === true;
      case 'tree': case 'links': return ready[step.id] === true; // loading or an error leaves the step's onReady false
      case 'domains': return ready.domainsSettled === true; // loading or an error; invalid names do not block Next
      case 'usecases': return ready.usecases === true;
      case 'filters': return true;
      default: return false;
    }
  })();
  const last = index === steps.length - 1;

  const start = async () => {
    setStarting(true);
    setStartError('');
    try {
      if (findPath) {
        const p = launchParams();
        if (draft.path === PATH_MATCH) p['15_operation'] = OPERATION_MATCH;
        // The launch body of today's flow also holds the business name and a session id; launchPlan gives each planned run its own session id.
        p['00_business_name'] = draft.businessName;
        p['14_session_id'] = '';
        const client = await planClient();
        // W7 (RunsPlanStep) writes draft.runPlan.runs[i] { plan, selected }: the ticked plans launch, the unticked ones are deferred.
        const planned = draft.runPlan && Array.isArray(draft.runPlan.runs) ? draft.runPlan.runs : null;
        // RC6-WIZ-03: the wizard names the session, so it can ask how many tables the launch has labelled while the launch is pending.
        const sid = newSessionId();
        const runs = (planned ? launchRunsOf(draft.runPlan) : draft.runs || []).map((run) => ({ ...run, plan: { ...run.plan, session_id: sid } }));
        setFindId(sid);
        const r = await client.launchPlan(runs, {
          joins: draft.joins, removedLinks: draft.removed_links, params: p, businessName: draft.businessName, path: draft.path, catalogs: draft.scopeCatalogs, useCases: draft.useCases, tree: draft.tree, domains: draft.domains,
          profileId: api.current.profileId || draft.profileId, inspireDatabase: p['02_inspire_database'], warehouseId: settings.warehouseId,
        });
        const first = (r.runs || [])[0] || {};
        // REQ-762: a launch the server refused (every run failed, none queued or running) stays on Review with the reason, never a Monitor that waits.
        const refused = (r.runs || []).filter((x) => x.status === 'failed');
        if (refused.length && refused.length === (r.runs || []).filter((x) => x.status !== 'deferred').length) throw new Error(refused[0].reason || 'The run did not start.');
        api.current.finish?.();
        clearWizardDraft(draftKey, wizStore());
        onLaunched?.(r.session_id ?? first.session_id, first.job_run_id ?? first.run_id, [...(r.warnings || []), ...refused.map((x) => `${x.domain || x.plan_id} did not start: ${x.reason || 'the run did not start.'}`)], []);
      } else {
        await api.current.start();
      }
    } catch (err) {
      setStartError(parseApiErrorMessage(err.message));
    } finally {
      setFindId(null);
      setStarting(false);
    }
  };

  // W4 and W6 take the scope as draft.catalogs (names); the shell keeps it as scopeCatalogs (null is the whole Unity Catalog).
  // The choose path classifies the catalogs of the picks (draft.chosen); the tables left in are narrowed to the picks above.
  const guidedDraft = useMemo(() => ({ ...draft, catalogs: picks ? [...new Set(picks.map((x) => x.split('.')[0]))] : Array.isArray(draft.scopeCatalogs) ? draft.scopeCatalogs : [] }), [draft, picks]);
  // The Links step reads table names; draft.tables holds { name, comment }.
  const linksDraft = useMemo(() => ({ ...guidedDraft, tables: Array.isArray(draft.tables) ? draft.tables.map((t) => t.name) : draft.tables }), [guidedDraft, draft.tables]);
  const stepProps = { draft, setDraft, settings, apiFetch, registerStart, launchParams, onEditStep, catalogCache };
  const stillChecking = checked.pending.length ? `Still checking ${checked.pending.join(', ')}. Next and Start stay off until the check completes.` : '';
  const dataChecks = [...(stillChecking ? [stillChecking] : []), ...(count === 0 ? [`${lp.summary.scope || 'The data you picked'} has no tables to discover. Pick data that has tables.`] : []), ...checked.lines, ...(inSamples(draft.chosen) ? [SAMPLES_NOTICE] : [])];
  const late = ['tree', 'links', 'filters', 'domains', 'review'].includes(step.id) ? checked.unreadable.filter((t) => !(draft.leftOut || []).includes(t)) : []; // REQ-AUD-04
  const body = (() => {
    switch (step.id) {
      case 'start': return <StartStep onNoData={onNoData} setSlot={setSlot} />;
      case 'path': return <PathStep draft={draft} setDraft={setDraft} />;
      case 'tree': case 'domains': return <GuidedStep key={step.id} id={step.id} props={{ ...stepProps, draft: guidedDraft, onReady: readyFor(step.id), onSettled: readyFor('domainsSettled') }} />;
      case 'review': return (
        <AdvancedStep draft={draft} setDraft={setDraft} setSlot={setSlot} onEditStep={onEditStep} summary={lp.summary}>
          <GuidedStep key="runs" id="runs" props={{ ...stepProps, draft: guidedDraft, onReady: readyFor('runs') }} />
        </AdvancedStep>
      );
      case 'filters': return <section data-wiz-step="filters" className="space-y-4"><div ref={setSlot} /></section>;
      case 'data': return <DataStep {...stepProps} onReady={readyFor('data')} count={count} locked={locked} onLocked={setLocked} checks={dataChecks} unreadable={checked.unreadable} />;
      case 'usecases': return <MatchUseCasesStep {...stepProps} onReady={readyFor('usecases')} />;
      default: return null;
    }
  })();
  const error = startError || lp.launchError;
  const busy = starting || lp.launching;
  const progress = findProgress || lp.labelProgress;
  const startable = named && count !== 0 && !checked.pending.length && (!draft.runPlan || planStartable(draft.runPlan));

  // I6: left of the buttons, "<business> · N tables · K domains" after Start; the runs count on review.
  const known = [draft.businessName, Array.isArray(draft.tables) && plural(draft.tables.length, 'table'), Array.isArray(draft.domains) && plural(draft.domains.length, 'domain')].filter(Boolean).join(' · ');
  const footer = (
    <>
      {(index > 0 || !canNext) && (
        <span data-wiz-footer-left="" className="me-auto text-xs text-text-secondary">
          {index === 0 ? 'Enter a business name to continue' : step.id === 'path' ? 'Pick one to continue' : last && draft.runPlan ? <span data-runs-footer="">{footerText(draft.runPlan)}</span> : !canNext && !last ? 'Next unlocks when this step finishes' : known}
        </span>
      )}
      {draftBack && <button data-variant="secondary" type="button" data-wiz-start-over="" onClick={startOver} disabled={busy} className="glow-focus inline-flex min-h-6 items-center text-xs font-semibold text-primary-fg underline">Start over</button>}
      {error && <PlainMessage text={error} open role="alert" data-wiz-error="" className="me-auto text-xs text-error-fg" />}
      {busy && (
        <span data-wiz-label-progress="" role="status" className="text-xs text-text-secondary">
          {progress?.total > 0 && progress.done < progress.total ? `Labelling tables: ${progress.done} of ${progress.total} tables` : <>{lp.launchNote || 'Creating the run'}<Elapsed /></>}
          <ProgressBar done={progress?.done} total={progress?.total} label="Creating the run" />
        </span>
      )}
      {checked.pending.length > 0 && <Button variant="secondary" data-wiz-check-again="" onClick={checked.retry}>Check again</Button>}
      <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
      {index > 0 && <Button variant="secondary" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={busy}>Back</Button>}
      {last ? (
        <Button data-wiz-start="" onClick={start} disabled={busy || !startable}>
          {busy ? <><Loader2 size={14} className="animate-spin" aria-hidden /> Starting the run...</> : <><Play size={14} aria-hidden /> {draft.path === PATH_MATCH ? 'Start matching' : findPath ? `Run all ${startN} selected` : 'Start discovery'}</>}
        </Button>
      ) : (
        <Button onClick={() => setIndex((i) => Math.min(steps.length - 1, i + 1))} disabled={!canNext}>Next</Button>
      )}
    </>
  );

  return (
    <>
      <ModalDialog titleId="start-wizard-title" title={draft.path === PATH_MATCH ? WIZ_TITLE_MATCH : WIZ_TITLE} onClose={askLeave} widthClass="h-[min(820px,92vh)] max-w-[min(1280px,94vw)]" footer={footer}
        dialogAttrs={{ 'data-start-wizard': '' }}
        header={<WizHeader titleId="start-wizard-title" title={draft.path === PATH_MATCH ? WIZ_TITLE_MATCH : WIZ_TITLE} onClose={onClose} steps={steps} index={index} heading={step.heading} stepId={step.id} />}>
        <div>
          <div className="min-w-0">
            {step.id !== 'data' && late.length > 0 && <AccessNote tables={late} count={count} onLeave={() => setDraft(leaveOut(draft, late))} />}
            {body}
            {/* REQ-603: the Links read starts when Classify finishes, so the one Links step stays mounted (hidden) from then on. */}
            {(step.id === 'links' || (Array.isArray(draft.tables) && draft.tables.length > 1)) && (
              <div hidden={step.id !== 'links'}><GuidedStep id="links" props={{ ...stepProps, draft: linksDraft, onReady: readyFor('links') }} /></div>
            )}
          </div>
        </div>
      </ModalDialog>
      <div hidden>
        <LaunchPage settings={settings} update={update} onLaunched={onLaunched} step={lpStep} wiz={wiz} />
      </div>
    </>
  );
}
