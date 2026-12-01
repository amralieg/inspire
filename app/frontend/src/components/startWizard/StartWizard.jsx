// REQ-577, REQ-578: the Start New Discovery wizard shell. A modal with step pills, Next and Back, and the steps of lib/startWizard.js stepsOf().
// One LaunchPage stays mounted for the whole wizard and draws the form part of each step (business, picker, goals, settings) into the
// step's slot, so what the person typed survives Back and Next. Lane B (Find, Plan) and lane C (Match) steps are separate components.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Play, Sparkles, ListChecks } from 'lucide-react';
import ModalDialog from '../ModalDialog';
import BusyNote, { Elapsed, ProgressBar } from '../BusyNote';
import Button from '../ui/Button';
import LaunchPage from '../../pages/LaunchPage';
import DataStep from './DataStep';
import DiscoverKindStep from './DiscoverKindStep';
import ScopeStep from './ScopeStep';
import AdvancedStep from './AdvancedStep';
import MatchUseCasesStep from './MatchUseCasesStep';
import WizardJoins, { joinText, keptJoins, joinsInScope } from './WizardJoins';
import { SCOPE_OPS, scopesFromObject } from '../../lib/tableScope';
import { newSessionId } from '../../lib/runState';
import { plural } from '../../lib/plural';
import { parseApiErrorMessage } from '../../lib/ucPermissionErrors';
import {
  COMING_TEXT, launchRunsOf, planStartable, DATA_CHOOSE, DATA_FIND, DATA_TEXT, OPERATION_MATCH, PATH_DISCOVER, PATH_MATCH, PATH_TEXT, STEP, WIZ_TITLE, WIZ_TITLE_MATCH, stepsOf, tablesIn,
} from '../../lib/startWizard';
import { PlainMessage } from '../TechnicalDetails';

const NO_PICKS = [];
const EMPTY_DRAFT = { path: '', businessName: '', profileId: '', dataChoice: '', catalogs: [], scopeCatalogs: null, advancedTab: 'goals', plan: null, joins: [], useCases: [], useCaseSource: 'paste' };
const FORM_STEPS = ['business', 'goals', 'settings'];

// REQ-587 W4-W7 are other lanes' components, loaded by these exact names. A glob only lists the files that exist, so a missing one shows
// "coming in this build" and the build still runs. The props are { draft, setDraft } plus the shell's step props.
const GUIDED_FILES = import.meta.glob(['./ClassifyTreeStep.jsx', './LinksStep.jsx', './DomainsStep.jsx', './RunsPlanStep.jsx']);
const GUIDED_FILE = { tree: './ClassifyTreeStep.jsx', links: './LinksStep.jsx', domains: './DomainsStep.jsx', runs: './RunsPlanStep.jsx' };
const GUIDED_TITLE = { tree: 'Classify your data', links: 'Links between tables', domains: 'Domains', runs: 'Runs' };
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
      <h3 className="text-base font-bold text-text-primary">{GUIDED_TITLE[id]}</h3>
      {load ? <BusyNote text="Loading this step" className="text-sm text-text-secondary" /> : <p className="text-sm text-text-secondary">{COMING_TEXT}</p>}
    </section>
  );
}

function Pills({ steps, index }) {
  return (
    <ol aria-label="Steps" className="flex flex-wrap items-center gap-x-1 gap-y-1 text-xs">
      {steps.map((item, i) => (
        <li key={item.id} aria-current={i === index ? 'step' : undefined}
          className={`shrink-0 whitespace-nowrap rounded-full ${i === index ? 'bg-db-red-50 text-db-red-fg font-semibold' : i < index ? 'text-text-primary' : 'text-text-tertiary'}`}>
          <span className="inline-flex items-center gap-1 px-1 py-1">{i + 1}. {item.label}</span>
        </li>
      ))}
    </ol>
  );
}

function StartStep({ draft, setDraft, onNoData }) {
  return (
    <section data-wiz-step="start" className="space-y-4">
      <h3 className="text-base font-bold text-text-primary">What would you like to do?</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[PATH_DISCOVER, PATH_MATCH].map((id) => (
          <button key={id} type="button" data-wiz-path={id} aria-pressed={draft.path === id} onClick={() => setDraft({ path: id })}
            className={`rounded-lg border p-4 text-start transition-smooth glow-focus ${draft.path === id ? 'border-db-red/40 bg-db-red-50' : 'border-border bg-surface hover:border-border-strong'}`}>
            {id === PATH_DISCOVER ? <Sparkles size={20} aria-hidden className="mb-2 text-db-red-fg" /> : <ListChecks size={20} aria-hidden className="mb-2 text-db-red-fg" />}
            <span className="block text-sm font-semibold text-text-primary">{PATH_TEXT[id]}</span>
            <span className="mt-1 block text-xs text-text-secondary">
              {id === PATH_DISCOVER ? 'Inspire reads your data and proposes the use cases it supports.' : 'Bring the use cases you have and see how well your data supports each one.'}
            </span>
          </button>
        ))}
      </div>
      {onNoData && (
        <p className="text-xs text-text-secondary">
          <button type="button" data-wiz-no-data="" onClick={onNoData} className="font-semibold text-primary-fg hover:underline">Try it on sample tables</button>
        </p>
      )}
    </section>
  );
}

function SlotStep({ id, title, hint, setSlot }) {
  return (
    <section data-wiz-step={id} className="space-y-4">
      <h3 className="text-base font-bold text-text-primary">{title}</h3>
      {hint && <p className="text-sm text-text-secondary">{hint}</p>}
      <div ref={setSlot} />
    </section>
  );
}

// c33 integration (REQ-577): the review names the plan the Find step made, so the person sees how many runs Start launches.
const findText = (plan) => {
  const n = plan && Array.isArray(plan.runs) ? plan.runs.length : 0;
  return n ? `${DATA_TEXT[DATA_FIND]}: plan of ${n} run${n === 1 ? '' : 's'}` : DATA_TEXT[DATA_FIND];
};

// REQ-584: the joins kept, named, and how many were taken out.
const joinsText = (joins, tables, loading) => {
  if (loading) return 'Join suggestions still loading';
  const kept = keptJoins(joins, tables);
  const out = joinsInScope(joins, tables).length - kept.length;
  if (!kept.length && !out) return 'No joins';
  return `${kept.length ? kept.map(joinText).join(', ') : 'No joins kept'}${out ? ` (${out} removed)` : ''}`;
};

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
      if (s) return apiFetch(`/api/tables/${encodeURIComponent(c)}/${encodeURIComponent(s)}?warehouse_id=${wh}`).then((d) => d.count ?? (d.tables || []).length);
      // a catalog the scope counts do not list (the built-in samples, or no counts) is added up from its schemas
      return apiFetch(`/api/inspire/scope/counts?warehouse_id=${wh}`).then((d) => ((d.catalogs || []).find((x) => x.name === c) || {}).tables ?? NaN, () => NaN)
        .then((n) => (Number.isNaN(n) ? apiFetch(`/api/catalogs/${encodeURIComponent(c)}/schemas?warehouse_id=${wh}`).then((d) => Promise.all((d.schemas || []).map((x) => one(`${c}.${x.name}`)))).then((a) => a.reduce((x, y) => x + y, 0)) : n));
    };
    setCount(null);
    if (top.length) Promise.all(top.map((p) => one(p).catch(() => NaN))).then((n) => { if (live) setCount(n.some(Number.isNaN) ? null : n.reduce((a, b) => a + b, 0)); });
    return () => { live = false; };
  }, [apiFetch, warehouseId, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return count;
}

// RC3-W2b-06: the run check the launch makes, asked before Start so a warning (for example tables the App cannot read) shows while the person can still change the data.
function useRunCheck(apiFetch, warehouseId, launchParams, on) {
  const [lines, setLines] = useState([]);
  const body = on ? JSON.stringify({ params: launchParams(), warehouse_id: warehouseId }) : '';
  useEffect(() => {
    let live = true;
    setLines([]);
    if (body) apiFetch('/api/run/check', { raise: false, method: 'POST', body }).then((c) => { if (live) setLines([c?.error, ...(Array.isArray(c?.warnings) ? c.warnings : [])].filter((x) => typeof x === 'string' && x)); }).catch(() => {});
    return () => { live = false; };
  }, [apiFetch, body]);
  return lines;
}

function CheckLines({ lines }) {
  return lines.map((t) => <PlainMessage key={t} text={t} role="status" data-wiz-check="" className="whitespace-pre-line text-sm text-warning-fg" />);
}

// RC5-DIS-09: value cannot be measured on the built-in samples catalog; the how-to copies the tables into a catalog the person owns.
const SAMPLES_NOTICE = 'Value cannot be measured on the sample data. To measure it, copy the tables with CREATE TABLE ... AS SELECT into a catalog you own, then pick your copy.';
const inSamples = (picks) => (picks || []).some((n) => n === 'samples' || n.startsWith('samples.'));

// RC6-DIS-01: the row filters and the use case label of the run, one line per table, read from the 17_table_scope text the launch sends.
const SCOPE_OP_LABEL = Object.fromEntries(SCOPE_OPS.map((o) => [o.op, o.label]));
function filterLines(scope) {
  const { scopes, label } = scopesFromObject(scope);
  const lines = Object.entries(scopes).map(([table, e]) => [table, e.rows.filter((r) => !r.group).map((r) => `${r.column} ${SCOPE_OP_LABEL[r.op] || r.op} ${r.values.join(' and ')}`)])
    .filter(([, f]) => f.length).map(([table, f]) => `${table.split('.').pop()}: ${f.join('; ')}`);
  return { filters: lines.join('; '), label: label || '' };
}

function ReviewStep({ draft, lp, tables, findPath, onEditStep, count, checked }) {
  const scope = lp.summary.scope ? `${lp.summary.scope}${count == null ? '' : `: ${count} table${count === 1 ? '' : 's'}`}` : 'Not set';
  const { filters, label } = filterLines(lp.summary.tableScope);
  const rows = [
    ['business', 'Business', draft.businessName || lp.business || 'Not set'],
    ['data', 'Data', draft.dataChoice === DATA_FIND ? findText(draft.plan) : scope.replace(/,(?=\S)/g, ', ')],
    ...(filters ? [['filters', 'Row filters', filters]] : []),
    ...(label ? [['label', 'Use case label', label]] : []),
    ...(tables.length > 1 ? [['joins', 'Joins', joinsText(draft.joins, tables, draft.joinsLoading)]] : []),
    ['goals', 'Goals', lp.summary.goals || 'none set'],
    ['settings', 'Settings', [lp.summary.discovery, lp.summary.quality].filter(Boolean).join(', ') || 'Default settings'],
  ];
  return (
    <section data-wiz-step="review" className="space-y-4">
      <h3 className="text-base font-bold text-text-primary">Check and start</h3>
      {count === 0 && <PlainMessage text={`${lp.summary.scope || 'The data you picked'} has no tables to discover. Edit the Data step and pick data that has tables.`} role="alert" data-wiz-check="" className="text-sm text-error-fg" />}
      <CheckLines lines={checked} />
      {inSamples(draft.chosen) && <PlainMessage text={SAMPLES_NOTICE} role="status" data-wiz-samples="" className="text-sm text-warning-fg" />}
      <dl className="divide-y divide-border rounded-lg border border-border">
        {rows.map(([id, label, value]) => (
          <div key={id} className="flex items-start gap-3 px-4 py-3">
            <dt className="w-24 shrink-0 text-xs font-semibold text-text-secondary">{label}</dt>
            <dd className="min-w-0 flex-1 break-words text-sm text-text-primary">{value}</dd>
            <button type="button" data-wiz-edit={id} onClick={() => onEditStep(id === 'joins' ? (findPath ? 'plan' : 'data') : id === 'filters' || id === 'label' ? 'settings' : id)} className="shrink-0 text-xs font-semibold text-primary-fg hover:underline">Edit</button>
          </div>
        ))}
      </dl>
    </section>
  );
}

// RC6-DIS-11 (T-DIS-03): count chips of the ticked data: catalogs, schemas, and the tables they hold.
function SideCard({ draft, lp, count }) {
  const chosen = Array.isArray(draft.chosen) ? draft.chosen : [];
  const chips = [['catalog', 0], ['schema', 1]].map(([w, dots]) => [w, chosen.filter((n) => n.split('.').length - 1 === dots).length]).filter(([, n]) => n);
  return (
    <aside data-wiz-side="" className="rounded-lg border border-border bg-bg-subtle/50 p-4 text-sm">
      <h4 className="text-xs font-bold text-text-secondary">Your discovery so far</h4>
      <p className="mt-2 break-words text-text-primary">{draft.businessName || lp.business || 'No business yet'}</p>
      <p className="mt-1 text-xs text-text-secondary">{PATH_TEXT[draft.path]}</p>
      {chosen.length > 0 && <p data-wiz-chips="" className="mt-2 flex flex-wrap gap-1 text-xs text-text-primary">{[...chips.map(([w, n]) => plural(n, w)), count != null && `holds ${plural(count, 'table')}`].filter(Boolean).map((t) => <span key={t} className="rounded-full border border-border px-2 py-0.5">{t}</span>)}</p>}
    </aside>
  );
}

export default function StartWizard({ settings, update, apiFetch, onClose, onNoData, onLaunched }) {
  const [draft, setDraftState] = useState(EMPTY_DRAFT);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const setDraft = useCallback((patch) => setDraftState((d) => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch) })), []);
  const [index, setIndex] = useState(0);
  const catalogCache = useRef({});
  const [ready, setReady] = useState({});
  const [lp, setLp] = useState({ business: '', hasData: false, profileId: '', launching: false, launchError: '', summary: {} });
  const [slot, setSlot] = useState(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState('');
  const [findProgress, setFindProgress] = useState(null);
  const api = useRef({});
  const startFn = useRef(null);
  const lpBusiness = useRef('');
  const readyFns = useRef({});

  const steps = stepsOf(draft.path, draft.dataChoice);
  const step = steps[Math.min(index, steps.length - 1)];
  // REQ-587: the guided steps W3-W8 run on the find path of Discover and on Match; the launch options then leave out the two data keys they replace.
  const findPath = draft.path === PATH_MATCH || (draft.path === PATH_DISCOVER && draft.dataChoice === DATA_FIND);
  // Match: the use cases get their tables and domain when the person reaches the runs step. assignUseCases reads { ref, text } use cases and the
  // domains; the draft's use cases are numbered { input_no, name, description }, so each is sent under its number and the answer is merged back.
  const atRuns = draft.path === PATH_MATCH && index === steps.findIndex((x) => x.id === 'runs');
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
  useEffect(() => { if (draft.treeResult && Array.isArray(draft.tree)) setDraft({ tables: tablesIn(draft.treeResult, draft.tree) }); }, [draft.treeResult, draft.tree, setDraft]);

  // REQ-584: the tables the joins are about. The find path reads them from the plan (a join counts inside one run), the choose path from the picker.
  const planGroups = useMemo(() => (draft.plan && Array.isArray(draft.plan.runs) ? draft.plan.runs.map((r) => (r.tables || []).map((t) => t.table)) : []), [draft.plan]);
  const joinTables = useMemo(() => (draft.path !== PATH_DISCOVER ? [] : findPath ? [...new Set(planGroups.flat())] : (lp.tables || [])), [draft.path, findPath, planGroups, lp.tables]);
  useEffect(() => { if (!findPath) api.current.setRelationships?.(draft.joins || []); }, [draft.joins, findPath, lp.tables]);

  const readyFor = useCallback((id) => {
    if (!readyFns.current[id]) {
      readyFns.current[id] = (value) => setReady((m) => (m[id] === Boolean(value) ? m : { ...m, [id]: Boolean(value) }));
    }
    return readyFns.current[id];
  }, []);
  const registerStart = useCallback((fn) => { startFn.current = fn; }, []);
  const onEditStep = useCallback((id) => {
    const at = stepsOf(draft.path, draft.dataChoice).findIndex((s) => s.id === id);
    if (at >= 0) setIndex(at);
  }, [draft.path, draft.dataChoice]);

  const onState = useCallback((s) => {
    setLp((prev) => (JSON.stringify(prev) === JSON.stringify(s) ? prev : s));
    if (s.business !== lpBusiness.current) {
      lpBusiness.current = s.business;
      setDraft({ businessName: s.business });
    }
    setDraft((d) => (d.profileId === s.profileId ? {} : { profileId: s.profileId }));
  }, [setDraft]);
  useEffect(() => {
    if (draft.businessName !== lpBusiness.current) api.current.setBusinessName?.(draft.businessName);
  }, [draft.businessName]);

  const launchParams = useCallback(() => (api.current.launchParams ? api.current.launchParams() : {}), []);
  // The choose and match paths take the scope from the Data step grid (draft.chosen); the find path reads scopeCatalogs.
  const wiz = { slot, findPath, api: api.current, onState, chosen: findPath ? undefined : draft.chosen || NO_PICKS };
  const lpStep = step.id === 'scope' ? 'business' : step.id === 'advanced' ? (draft.advancedTab === 'settings' ? 'settings' : 'goals')
    : FORM_STEPS.includes(step.id) || step.id === 'data' ? step.id : 'hold';

  const canNext = (() => {
    switch (step.id) {
      case 'start': return Boolean(draft.path);
      case 'kind': return Boolean(draft.dataChoice);
      case 'scope': return Boolean((draft.businessName || '').trim()) && ready.scope !== false;
      case 'tree': case 'links': return ready[step.id] !== false; // loading or an error leaves the step's onReady false
      case 'domains': return ready.domainsSettled !== false; // loading or an error; invalid names do not block Next
      case 'runs': return ready.runs !== false;
      case 'business': return Boolean((draft.businessName || '').trim());
      case 'data': return lp.hasData;
      case 'usecases': return ready.usecases === true;
      case 'goals': case 'settings': return true;
      default: return false;
    }
  })();
  const nextLabel = step.id !== 'scope' ? 'Next' : draft.path === PATH_DISCOVER && draft.dataChoice === DATA_FIND ? 'Find suitable for me' : 'Classify';
  const last = index === steps.length - 1 && steps.length > 1 && step.id !== 'kind';
  // RC5-DIS-05: the table count of the pick, read once here so Review shows it and Start waits for a pick that holds tables (Inspire's own tables are not counted, REQ-387).
  // RC5-597-04: the one run check answers both the Data step and Review, so a catalog is never ticked as readable and then refused at Review.
  const checked = useRunCheck(apiFetch, settings.warehouseId, launchParams, !findPath && lp.hasData && (step.id === 'data' || last));
  const count = useTableCount(apiFetch, settings.warehouseId, (last || step.id === 'data') && !findPath && Array.isArray(draft.chosen) ? draft.chosen : []);

  const start = async () => {
    let pollTimer = null;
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
        const poll = () => apiFetch(`/api/inspire/labels/progress?session_id=${encodeURIComponent(sid)}`, { raise: false })
          .then((got) => { if (got && got.total > 0) setFindProgress({ done: got.done, total: got.total }); }).catch(() => {});
        poll();
        pollTimer = setInterval(poll, 1000);
        const r = await client.launchPlan(runs, {
          joins: draft.joins, removedLinks: draft.removed_links, params: p, businessName: draft.businessName, path: draft.path, catalogs: draft.scopeCatalogs, useCases: draft.useCases, tree: draft.tree, domains: draft.domains,
          profileId: api.current.profileId || draft.profileId, inspireDatabase: p['02_inspire_database'], warehouseId: settings.warehouseId,
        });
        const first = (r.runs || [])[0] || {};
        api.current.finish?.();
        onLaunched?.(r.session_id ?? first.session_id, first.job_run_id ?? first.run_id, r.warnings || [], []);
      } else {
        await api.current.start();
      }
    } catch (err) {
      setStartError(parseApiErrorMessage(err.message));
    } finally {
      clearInterval(pollTimer);
      setFindProgress(null);
      setStarting(false);
    }
  };

  // W4 and W6 take the scope as draft.catalogs (names); the shell keeps it as scopeCatalogs (null is the whole Unity Catalog).
  const guidedDraft = useMemo(() => ({ ...draft, catalogs: Array.isArray(draft.scopeCatalogs) ? draft.scopeCatalogs : [] }), [draft]);
  // The Links step reads table names; draft.tables holds { name, comment }.
  const linksDraft = useMemo(() => ({ ...guidedDraft, tables: Array.isArray(draft.tables) ? draft.tables.map((t) => t.name) : draft.tables }), [guidedDraft, draft.tables]);
  const stepProps = { draft, setDraft, settings, apiFetch, registerStart, launchParams, onEditStep, catalogCache };
  const body = (() => {
    switch (step.id) {
      case 'start': return <StartStep draft={draft} setDraft={setDraft} onNoData={onNoData} />;
      case 'kind': return <DiscoverKindStep draft={draft} setDraft={setDraft} />;
      case 'scope': return <ScopeStep {...stepProps} onReady={readyFor('scope')} setSlot={setSlot} />;
      case 'tree': case 'links': case 'domains': case 'runs': return <GuidedStep key={step.id} id={step.id} props={{ ...stepProps, draft: step.id === 'links' ? linksDraft : guidedDraft, onReady: readyFor(step.id), onSettled: readyFor('domainsSettled') }} />;
      case 'advanced': return <AdvancedStep draft={draft} setDraft={setDraft} setSlot={setSlot} />;
      case 'business': return <SlotStep id="business" title="Which business is this for?" hint="Name the company or business unit. Load a saved profile to reuse earlier settings." setSlot={setSlot} />;
      case 'data': return (
        <>
          <DataStep {...stepProps} setSlot={setSlot} />
          <CheckLines lines={checked} />
          {draft.path === PATH_DISCOVER && <div className="mt-5"><WizardJoins tables={joinTables} joins={draft.joins} setJoins={setDraft} settings={settings} inspireDatabase={launchParams()['02_inspire_database']} /></div>}
        </>
      );
      case 'goals': return <SlotStep id="goals" title="What should the use cases aim for?" setSlot={setSlot} />;
      case 'settings': return <SlotStep id="settings" title="How should Inspire run?" setSlot={setSlot} />;
      case 'review': return <ReviewStep draft={draft} lp={lp} tables={joinTables} findPath={findPath} onEditStep={onEditStep} count={count} checked={checked} />;
      case 'usecases': return <MatchUseCasesStep {...stepProps} onReady={readyFor('usecases')} />;
      default: return null;
    }
  })();
  const error = startError || lp.launchError;
  const busy = starting || lp.launching;
  const progress = findProgress || lp.labelProgress;
  const startable = Boolean(draft.businessName) && count !== 0 && (findPath ? !draft.runPlan || planStartable(draft.runPlan) : lp.hasData);

  const footer = (
    <>
      {error && <PlainMessage text={error} role="alert" data-wiz-error="" className="me-auto text-xs text-error-fg" />}
      {busy && (
        <span data-wiz-label-progress="" role="status" className="text-xs text-text-secondary">
          {progress?.total > 0 && progress.done < progress.total ? `Labelling tables: ${progress.done} of ${progress.total} tables` : <>Creating the run<Elapsed /></>}
          <ProgressBar done={progress?.done} total={progress?.total} label="Creating the run" />
        </span>
      )}
      <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
      {index > 0 && <Button variant="secondary" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={busy}>Back</Button>}
      {last ? (
        <Button data-wiz-start="" onClick={start} disabled={busy || !startable}>
          {busy ? <><Loader2 size={14} className="animate-spin" aria-hidden /> Starting the run...</> : <><Play size={14} aria-hidden /> {findPath ? 'Start Selected Runs Now' : draft.path === PATH_MATCH ? 'Start matching' : 'Start discovery'}</>}
        </Button>
      ) : (
        <Button aria-label={nextLabel === 'Classify' ? 'Next' : nextLabel} onClick={() => setIndex((i) => Math.min(steps.length - 1, i + 1))} disabled={!canNext}>{nextLabel}</Button>
      )}
    </>
  );

  const showSide = draft.path === PATH_DISCOVER && step.id !== 'start';
  return (
    <>
      <ModalDialog titleId="start-wizard-title" title={draft.path === PATH_MATCH ? WIZ_TITLE_MATCH : WIZ_TITLE} onClose={onClose} widthClass="max-w-[min(92vw,1280px)]" footer={footer}
        dialogAttrs={{ 'data-start-wizard': '' }}>
        <Pills steps={steps} index={index} />
        <div className={showSide ? 'grid grid-cols-1 gap-5 md:grid-cols-[1fr_14rem]' : ''}>
          <div className="min-w-0">{body}</div>
          {showSide && <SideCard draft={draft} lp={lp} count={count} />}
        </div>
      </ModalDialog>
      <div hidden>
        <LaunchPage settings={settings} update={update} onLaunched={onLaunched} step={lpStep} wiz={wiz} />
      </div>
    </>
  );
}
