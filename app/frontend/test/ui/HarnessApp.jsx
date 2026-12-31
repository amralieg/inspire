import { useMemo, useState } from 'react';
import ImplementWizard from '../../src/pages/ImplementWizard';
import ImplementPage from '../../src/pages/ImplementPage';
import ResultsPage from '../../src/pages/ResultsPage';
import InspireScoreBadge from '../../src/components/InspireScoreBadge';
import ImplementCardActions from '../../src/components/ImplementCardActions';
import Header from '../../src/components/Header';
import ShowcaseBar from '../../src/components/ShowcaseBar';
import LandingPage from '../../src/pages/LandingPage';
import RunPage from '../../src/pages/RunPage';
import ChoosePage from '../../src/pages/ChoosePage';
import FindDataStep from '../../src/components/startWizard/FindDataStep';
import DiscoverKindStep from '../../src/components/startWizard/DiscoverKindStep';
import DataStep from '../../src/components/startWizard/DataStep';
import LinksStep from '../../src/components/startWizard/LinksStep';
import PlanStep from '../../src/components/startWizard/PlanStep';
import MatchUseCasesStep from '../../src/components/startWizard/MatchUseCasesStep';
import MatchReviewStep from '../../src/components/startWizard/MatchReviewStep';
import RunsPlanStep from '../../src/components/startWizard/RunsPlanStep';
import { MONITOR_TAB, REVIEW_TAB, opensMonitor, pageHash } from '../../src/lib/runPages';
import AdvancedStep from '../../src/components/startWizard/AdvancedStep';
import { usePlanAdvance } from '../../src/lib/wizPlanClient';
import LaunchPage from '../../src/pages/LaunchPage';
import SetupWizard from '../../src/pages/SetupWizard';
import ConfigPage from '../../src/pages/ConfigPage';
import SettingsPanel from '../../src/components/SettingsPanel';
import MonitorPage from '../../src/pages/MonitorPage';
import GenerateDataPage from '../../src/pages/GenerateDataPage';
import App from '../../src/App';
import UseCaseCard from '../../src/components/UseCaseCard';
import DataGrid from '../../src/components/DataGrid';
import { RESULTS_FRAME } from '../../src/lib/layout';
import { ThemeProvider } from '../../src/ThemeContext';
import { ValueBulkRunProvider } from '../../src/lib/valueBulkRun';
import { DocsRunProvider } from '../../src/lib/docsRun.jsx';
import { makeApiFetch, makeApiPostJson } from '../../src/lib/apiClient';
import { caseIdOf, implementState, notebookStatus } from '../../src/lib/implementWizard';
import MvpValuePanel from '../../src/components/MvpValuePanel';
import { measureAnswersOf, measureRows, specWithMeasure } from '../../src/lib/measureSettings';
import { HARNESS_USE_CASE, HARNESS_SETTINGS, HARNESS_SESSION_ID } from './implementFixtures.js';

const AUTH = { token: 'tok', databricksHost: 'https://workspace.example.com' };
const SETTINGS = { ...HARNESS_SETTINGS, ...AUTH };

// run="bare": Monitor opened with no session and no run, as the App shows it on /#/monitor with nothing open (FW1 D5).
function MonitorHarness({ run }) {
  const bare = run === 'bare';
  const [runId, setRunId] = useState(run === 'none' || bare ? null : '777');
  const [launchNotes, setLaunchNotes] = useState({ runId: run === 'launched' ? '777' : null, notes: [] });
  return (
    <ThemeProvider><ValueBulkRunProvider>
      <MonitorPage key={runId ?? ''} settings={SETTINGS} update={() => {}} sessionId={bare ? null : HARNESS_SESSION_ID} runId={runId} launchedHere={launchNotes.runId === runId} onComplete={() => {}}
        onResultsSession={() => {}} onOpenImplement={() => {}} onOpenRuns={() => { window.__runsOpened = true; }} onGenerateData={() => { window.__generateOpened = true; }} onRunAgain={(_sid, rid) => { setLaunchNotes({ runId: null, notes: [] }); setRunId(String(rid)); }} />
    </ValueBulkRunProvider></ThemeProvider>
  );
}

export default function HarnessApp({ open, nest, discoveryType, step = '', run = '' }) {
  const content = <HarnessContent open={open} discoveryType={discoveryType} step={step} run={run} />;
  if (!nest) return content;
  return (
    <>
      <header data-harness-header="" className="sticky top-0 z-40 h-16 bg-surface border-b border-border">App header</header>
      <main className="page-enter">
        <div style={{ transform: 'translateZ(0)' }}>
          <div style={{ height: 2400 }}>A long results page</div>
          {content}
        </div>
      </main>
    </>
  );
}

// REQ-510 L1: the shared More menu on its own. The glob keeps the harness bundle building before the file exists (the test then fails on
// "MoreMenu missing", not on a bundle error).
const MORE_MENU = Object.values(import.meta.glob('../../src/components/ui/MoreMenu.jsx', { eager: true }))[0]?.default || null;
function MoreMenuHarness() {
  const [picked, setPicked] = useState([]);
  if (!MORE_MENU) return <p data-more-menu-missing="">MoreMenu missing</p>;
  const MoreMenu = MORE_MENU;
  const push = (what) => setPicked((prev) => [...prev, what]);
  return (
    <ThemeProvider>
      <div className="p-6 flex items-center gap-3">
        <button type="button">Main action</button>
        <MoreMenu items={[
          { label: 'Download profile', onSelect: () => push('download') },
          { label: 'Go to Build', onSelect: () => push('build') },
          { label: 'Not now', onSelect: () => push('off'), disabled: true },
          { label: 'Delete run', onSelect: () => push('delete'), danger: true },
        ]} />
        <MoreMenu label="More for Acme" items={[{ label: 'Quick view', onSelect: () => push('quick') }]} />
      </div>
      <output aria-label="More picks" className="sr-only">{picked.join(',')}</output>
    </ThemeProvider>
  );
}

function LandingHarness() {
  const [clicks, setClicks] = useState([]);
  const push = (what) => setClicks((prev) => [...prev, what]);
  return (
    <ThemeProvider>
      <LandingPage onStart={() => push('start')} onOpenSetup={() => push('setup')} />
      <output aria-label="Landing clicks" className="sr-only">{clicks.join(',')}</output>
    </ThemeProvider>
  );
}

function HarnessContent({ open, discoveryType, step, run }) {
  if (open === 'valuePanel') return <ValuePanelHarness step={step} />;
  if (open === 'app') return <App />;
  if (open === 'badge') return <div className="p-6"><div data-badge="match"><InspireScoreBadge score={7} match /></div><div data-badge="discover"><InspireScoreBadge score={7} /></div></div>;
  if (open === 'deepValue') {
    const deep = { formula: 'tickets_per_year * minutes_saved * cost_per_minute', inputs: [{ name: 'tickets_per_year', value: 12000, source: 'data' }, { name: 'minutes_saved', value: 6, source: 'assumption' }],
      ramp: [0.25, 0.6, 1], cost: 40000, low: 30000, expected: 65000, high: 90000 };
    return <div className="p-6"><UseCaseCard uc={{ No: 'N01-U01', Name: 'Zorblax tuning', 'Deep Value': deep }} index={0} visible canCalculate onCalculate={() => {}} /></div>;
  }
  if (open === 'card') return <CardHarness />;
  if (open === 'run') return <RunHarness />;
  if (open === 'runs') return <RunsHarness step={step} />;
  if (open === 'results') return <ResultsHarness />;
  if (open === 'landing') return <LandingHarness />;
  if (open === 'choose') return <ChooseHarness />;
  if (open === 'wizStep') return <WizStepHarness step={step} />;
  if (open === 'setup') return <SetupHarness blank={step === 'blank'} />;
  if (open === 'monitor') return <MonitorHarness run={run} />;
  if (open === 'config') return <ConfigHarness />;
  if (open === 'settings') return <SettingsHarness />;
  if (open === 'launch') return <LaunchHarness />;
  if (open === 'generate') {
    return (
      <ThemeProvider>
        <GenerateDataPage settings={{ ...SETTINGS, ...(step === 'noauth' ? { token: '', databricksHost: '', serverEnvHasPat: false } : {}), inspireDatabase: 'main._inspire' }} onBack={() => {}} />
      </ThemeProvider>
    );
  }
  if (open === 'moreMenu') return <MoreMenuHarness />;
  if (open === 'grid') return step === 'bidi' ? <BidiGridHarness /> : <GridHarness wide={step === 'wide'} />;
  if (open === 'header') {
    return (
      <ThemeProvider>
        <Header page="results" setPage={() => {}} canMonitor canResults canRun canImplement={false} />
      </ThemeProvider>
    );
  }
  if (open === 'showcaseBar') return <ShowcaseBar showcase={{ title: 'Demo title', summary: 'A summary.' }} onGetStarted={() => {}} onLeave={() => {}} />;
  return <PageHarness open={open} discoveryType={discoveryType} step={step} />;
}

// The glob keeps the harness bundle building before RunsPage.jsx exists (its tests then fail on the missing page, not on the bundle).
const RUNS_MODULE = Object.values(import.meta.glob('../../src/pages/RunsPage.jsx', { eager: true }))[0] || {};
const RunsPage = RUNS_MODULE.default || (() => <p>RunsPage.jsx is missing</p>);
const SharedFindingNote = RUNS_MODULE.SharedFindingNote || (() => null);
// d6b (REQ-587): the Runs page, and the shared-finding notes a session card carries.
function RunsHarness({ step }) {
  const [opened, setOpened] = useState('');
  const cards = [
    { id: 'uc-1', name: 'One' },
    { id: 'uc-2', name: 'Two', merged_into: 'uc-1' },
    { id: 'uc-3', name: 'Three', cross_domain: true },
  ];
  return (
    <ThemeProvider>
      {step === 'cards'
        ? cards.map((c) => <div key={c.id} data-card={c.id}><SharedFindingNote card={c} cards={cards} onOpenCard={(id) => setOpened(id)} /></div>)
        : <RunsPage settings={SETTINGS} sessionId="5001" onOpen={(run) => setOpened(run.plan_id)} onOpenRun={(run) => setOpened(`pane:${run.plan_id}`)} />}
      <output aria-label="Opened">{opened}</output>
    </ThemeProvider>
  );
}

function RunHarness() {
  const [focus, setFocus] = useState(null);
  const [full, setFull] = useState(false);
  const [build, setBuild] = useState('');
  return (
    <ThemeProvider>
      <RunPage settings={SETTINGS} focusId={focus} onFocus={setFocus} onFull={setFull} onOpenBuild={(sid, uc) => setBuild(`${sid}:${uc}`)} />
      <output aria-label="Run full window" className="sr-only">{full ? 'yes' : 'no'}</output>
      <output aria-label="Opened Build" className="sr-only">{build}</output>
    </ThemeProvider>
  );
}

function CardHarness() {
  const [clicks, setClicks] = useState([]);
  const push = (what) => setClicks((prev) => [...prev, what]);
  const cards = [
    ['not-started', implementState(null, null), true],
    ['running', implementState({ status: 'filling' }, null), true],
    ['notebook', implementState(null, notebookStatus({ has_genie_code: 'Y' }, null)), true],
    ['no-session', implementState({ status: 'ready' }, null), false],
    ['uninstalled', implementState({ status: 'uninstalled' }, null), true],
  ];
  return (
    <div className="p-6 space-y-3">
      {cards.map(([id, status, canStart]) => (
        <div key={id} data-card={id} onClick={() => push(`card:${id}`)} className="border border-border rounded-lg py-3">
          <ImplementCardActions status={status} onImplement={canStart ? () => push(`start:${id}`) : undefined}
            onOpen={canStart ? () => push(`open:${id}`) : undefined} notebookUrl={canStart ? `https://workspace.example.com/#workspace/nb/${id}` : ''} />
        </div>
      ))}
      <output aria-label="Clicks">{clicks.join(',')}</output>
    </div>
  );
}

const GRID_ROWS = [
  { id: 'N01-U01', name: 'Predict churn', domain: 'Retention', score: '4.5', due: '2026-10-01' },
  { id: 'N01-U02', name: 'Score upsell', domain: 'Growth', score: '2', due: '2026-09-01' },
  { id: 'N01-U03', name: 'Segment shoppers', domain: 'Growth', score: '10', due: '' },
  { id: 'N02-U01', name: 'Forecast stock', domain: 'Inventory', score: '', due: '2026-11-15' },
];

function GridHarness({ wide }) {
  const [picked, setPicked] = useState('');
  const columns = [
    { key: 'id', label: 'No', fixed: true },
    { key: 'name', label: 'Use case' },
    { key: 'domain', label: 'Domain' },
    { key: 'score', label: 'Score' },
    ...(wide ? [{ key: 'owner', label: 'Owner', value: (r) => (r.domain === 'Growth' ? 'Ana' : 'Ben') }] : []),
    { key: 'due', label: 'Due' },
    { key: 'pick', label: 'Pick', fixed: true, render: (r) => <button type="button" onClick={() => setPicked(r.id)}>Pick {r.id}</button> },
  ];
  return (
    <div className="p-6">
      <DataGrid label="Sample use cases" grid="harness:use_cases" columns={columns} rows={GRID_ROWS} rowKey={(r) => r.id} pageSize={3}
        headClassName="px-2 py-1 text-left text-[11px]" cellClassName="px-2 py-1 text-[12px]" />
      <output aria-label="Picked">{picked}</output>
    </div>
  );
}

const BIDI_ROWS = [
  { id: 'N01-U01', name: 'توقع تسرب العملاء', units: '1,250 قطعة', score: '4.5', sql: 'SELECT churn FROM main.s.customers WHERE tier = 1' },
  { id: 'N01-U02', name: 'Score upsell', units: '980 pcs', score: '12.25', sql: 'اختر العملاء ذوي الإنفاق المرتفع' },
  { id: 'N01-U03', name: 'تقسيم المتسوقين', units: '12,400 قطعة', score: '10', sql: 'SELECT basket FROM main.s.orders LIMIT 10' },
  { id: 'N02-U01', name: 'Forecast stock', units: '7 pcs', score: '2', sql: 'SELECT units FROM main.s.stock' },
];

function BidiGridHarness() {
  const columns = [
    { key: 'id', label: 'No', fixed: true },
    { key: 'name', label: 'Use case' },
    { key: 'units', label: 'Units' },
    { key: 'score', label: 'Score' },
    { key: 'sql', label: 'Query' },
  ];
  return (
    <div className="p-6">
      <DataGrid label="Mixed use cases" grid="harness:bidi" columns={columns} rows={BIDI_ROWS} rowKey={(r) => r.id}
        headClassName="px-2 py-1 text-start text-[11px]" cellClassName="px-2 py-1 text-start text-[12px]" />
    </div>
  );
}

// c33 (REQ-577): ?demo=1 gives the page the demo showcase, so the pinned Demo row shows; the wizard launches report through onLaunched.
const HARNESS_DEMO = { id: 'demo', title: 'Demo run', business: 'Demo business', summary: 'A sample run on sample tables.', session_id: '1',
  mvps: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'].map((id) => ({ id, title: `MVP ${id}` })) };

function ChooseHarness() {
  const [opened, setOpened] = useState([]);
  const [clicks, setClicks] = useState([]);
  const [launched, setLaunched] = useState([]);
  const [launchNotes, setLaunchNotes] = useState([]);
  const demo = new URLSearchParams(window.location.search).get('demo') === '1' ? HARNESS_DEMO : null;
  const push = (what) => setClicks((list) => [...list, what]);
  return (
    <ThemeProvider>
      <ChoosePage settings={SETTINGS} onNewExperiment={() => push('new')} onNoData={() => push('no-data')} demo={demo}
        onDemo={demo ? () => push('demo') : undefined}
        onLaunched={(sid, runId, notes = []) => { setLaunched((list) => [...list, `${sid}:${runId}`]); setLaunchNotes((list) => [...list, ...notes]); }}
        onViewResults={(sid, rid, live) => { setOpened((list) => [...list, String(sid)]); window.location.hash = pageHash({ page: opensMonitor(rid, live) ? MONITOR_TAB : REVIEW_TAB, sessionId: sid, runId: rid }); }} />
      <output aria-label="Opened runs">{opened.join(',')}</output>
      <output aria-label="Start clicks" className="sr-only">{clicks.join(',')}</output>
      <output aria-label="Launched" className="sr-only">{launched.join(',')}</output>
      <output aria-label="Launch notes" className="sr-only">{launchNotes.join('\n')}</output>
    </ThemeProvider>
  );
}

// c33 (REQ-577, REQ-578, REQ-579): one lane B or C wizard step alone. The draft starts from window.__WIZ_DRAFT__ (a test init script);
// "Wizard draft" shows it as JSON, "Step ready" shows the last onReady value, "Harness start" runs the registered start.
const WIZ_STEPS = { links: LinksStep, find: FindDataStep, data: DataStep, kind: DiscoverKindStep, plan: PlanStep, usecases: MatchUseCasesStep, matchReview: MatchReviewStep, runsPlan: RunsPlanStep, advanced: AdvancedStep, review: AdvancedStep };
// REQ-587 W6: the glob keeps the bundle building before DomainsStep.jsx exists (the test then fails on the missing step).
const DOMAINS_STEP = Object.values(import.meta.glob('../../src/components/startWizard/DomainsStep.jsx', { eager: true }))[0]?.default || null;
if (DOMAINS_STEP) WIZ_STEPS.domains = DOMAINS_STEP;
// d2 (REQ-587 W4): the classification tree step is opened by id when its file exists (a glob never fails on a missing file).
const TREE_STEP = Object.values(import.meta.glob('../../src/components/startWizard/ClassifyTreeStep.jsx', { eager: true }))[0]?.default;
if (TREE_STEP) WIZ_STEPS.tree = TREE_STEP;
export const WIZ_HARNESS_PARAMS = { '00_business_name': 'Example Co', '01_uc_metadata': 'main', '04_table_election': 'All Tables', '02_operation_hint': '', '05_discovery_type': 'Standard', '06_use_cases_quality': 'Standard',
  '14_session_id': '', '15_operation': 'Discover Use Cases' };

function PlanAdvanceProbe() {
  const apiFetch = useMemo(() => makeApiFetch(AUTH), []);
  usePlanAdvance(apiFetch, { inspireDatabase: SETTINGS.inspireDatabase, warehouseId: SETTINGS.warehouseId });
  return <p>Plan advance mounted</p>;
}

function WizStepHarness({ step }) {
  const apiFetch = useMemo(() => makeApiFetch(AUTH), []);
  const [draft, setDraftState] = useState(() => ({ path: 'discover', businessName: 'Example Co', profileId: '', dataChoice: 'find', catalogs: [], plan: null,
    useCases: [], useCaseSource: 'paste', match: null, ...(window.__WIZ_DRAFT__ || {}) }));
  const [ready, setReady] = useState('no');
  const [start, setStart] = useState(null);
  const [launched, setLaunched] = useState('');
  const [edits, setEdits] = useState([]);
  const [failed, setFailed] = useState('');
  const [locked, setLocked] = useState([]); // the real wizard keeps the Data step's no-access catalogs here
  const [left, setLeft] = useState(false);
  window.__leaveStep = () => setLeft(true);
  if (left) return <p data-wiz-left="">left</p>;
  if (step === 'planAdvance') return <ThemeProvider><PlanAdvanceProbe /></ThemeProvider>;
  const Step = WIZ_STEPS[step];
  if (!Step) return <p>Unknown wizard step {step}</p>;
  const setDraft = (patch) => { (window.__order ||= []).push(patch && patch.treeResult ? 'draft' : 'other'); setDraftState((prev) => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) })); };
  const runStart = async () => {
    try {
      const got = await start();
      setLaunched(`${got.sessionId}:${got.runId}`);
    } catch (err) { setFailed(String(err && err.message || err)); }
  };
  return (
    <ThemeProvider>
      <Step draft={draft} setDraft={setDraft} settings={SETTINGS} apiFetch={apiFetch} onReady={(on) => { (window.__order ||= []).push(on ? 'ready' : 'notready'); setReady(on ? 'yes' : 'no'); }} locked={locked} onLocked={setLocked}
        registerStart={(fn) => setStart(() => fn)} launchParams={() => ({ ...WIZ_HARNESS_PARAMS })} onEditStep={(id) => setEdits((list) => [...list, id])} {...(window.__WIZ_PROPS__ || {})} />
      {start && <button type="button" onClick={runStart}>Harness start</button>}
      <output aria-label="Wizard draft" className="sr-only">{JSON.stringify(draft)}</output>
      <output aria-label="Step ready" className="sr-only">{ready}</output>
      <output aria-label="Launched" className="sr-only">{launched}</output>
      <output aria-label="Start failed" className="sr-only">{failed}</output>
      <output aria-label="Edit step" className="sr-only">{edits.join(',')}</output>
    </ThemeProvider>
  );
}

function LaunchHarness() {
  const [launched, setLaunched] = useState('');
  const [notes, setNotes] = useState(null);
  const blankDb = new URLSearchParams(window.location.search).get('db') === 'blank';
  return (
    <ThemeProvider>
      <LaunchPage settings={{ ...SETTINGS, serverEnvHasPat: true, ...(blankDb ? { inspireDatabase: '' } : {}) }} update={() => {}} onOpenResults={() => {}}
        onLaunched={(sid, runId, warnings, details) => { setLaunched(`${sid}:${runId}`); setNotes({ warnings, details }); }} />
      <output aria-label="Launched">{launched}</output>
      {notes?.warnings?.length > 0 && <MonitorPage settings={SETTINGS} update={() => {}} sessionId={HARNESS_SESSION_ID} runId={null} launchNotes={notes.warnings}
        launchDetails={notes.details} onComplete={() => {}} onResultsSession={() => {}} onOpenImplement={() => {}} />}
    </ThemeProvider>
  );
}

function SettingsHarness() {
  const [settings, setSettings] = useState(SETTINGS);
  const update = (key, value) => setSettings((prev) => ({ ...prev, [key]: typeof value === 'function' ? value(prev[key]) : value }));
  return (
    <ThemeProvider>
      <SettingsPanel settings={settings} update={update} onClose={() => {}} />
    </ThemeProvider>
  );
}

function ConfigHarness() {
  const [settings, setSettings] = useState(SETTINGS);
  const update = (key, value) => setSettings((prev) => ({ ...prev, [key]: typeof value === 'function' ? value(prev[key]) : value }));
  return (
    <ThemeProvider>
      <ConfigPage settings={settings} update={update} onConfigured={() => {}} />
    </ThemeProvider>
  );
}

function SetupHarness({ blank }) {
  const [settings, setSettings] = useState(blank ? { ...SETTINGS, databricksHost: '', warehouseId: '', inspireDatabase: '', notebookPath: '' } : { ...SETTINGS, notebookPath: '' });
  const [done, setDone] = useState(false);
  const update = (key, value) => setSettings((prev) => ({ ...prev, [key]: typeof value === 'function' ? value(prev[key]) : value }));
  return (
    <ThemeProvider>
      <SetupWizard settings={settings} update={update} onComplete={() => setDone(true)} />
      <output aria-label="Setup settings" className="sr-only">{JSON.stringify(settings)}</output>
      <output aria-label="Setup done" className="sr-only">{done ? 'yes' : 'no'}</output>
    </ThemeProvider>
  );
}

// ?showcase=<id> opens Review as a demo session (settings.showcase set), as the App does for See Demo.
function ResultsHarness() {
  const params = new URLSearchParams(window.location.search);
  const showcase = params.get('showcase') || '';
  const settings = { ...SETTINGS, ...(showcase ? { showcase } : {}), ...(params.get('manage') === 'no' ? { canManage: false } : {}) }; // D-C52-20: ?manage=no is a person without CAN MANAGE
  const [opened, setOpened] = useState('');
  return (
    <ValueBulkRunProvider>
      <DocsRunProvider>
      <div className={RESULTS_FRAME}>
        <ResultsPage
          settings={settings}
          update={() => {}}
          sessionId={HARNESS_SESSION_ID}
          onOpenImplement={(sid, id) => setOpened(`${sid}:${id}`)}
        />
        <output aria-label="Opened in Implement">{opened}</output>
      </div>
      </DocsRunProvider>
    </ValueBulkRunProvider>
  );
}

function PageHarness({ open, discoveryType, step }) {
  const [implemented, setImplemented] = useState(open === 'implement' ? caseIdOf(HARNESS_USE_CASE) : null);
  if (implemented) return <ImplementPage settings={SETTINGS} sessionId={HARNESS_SESSION_ID} focusId={implemented} />;
  return <WizardOnly discoveryType={discoveryType} step={step} onImplemented={(data) => setImplemented(data.use_case_id)} />;
}

function WizardOnly({ discoveryType, step, onImplemented }) {
  const apiFetch = useMemo(() => makeApiFetch(AUTH), []);
  const apiPostJson = useMemo(() => makeApiPostJson(AUTH), []);
  const [closed, setClosed] = useState(false);
  if (closed) return <p>The wizard is closed.</p>;
  return (
    <ImplementWizard
      uc={new URLSearchParams(window.location.search).get('noTable') ? { ...HARNESS_USE_CASE, primary_table: '', tables_involved: '' } : HARNESS_USE_CASE}
      sessionId={HARNESS_SESSION_ID}
      settings={SETTINGS}
      discoveryType={discoveryType}
      apiFetch={apiFetch}
      apiPostJson={apiPostJson}
      focus={step ? { step } : null}
      onClose={() => setClosed(true)}
      onImplemented={onImplemented}
      onOpenBuild={(useCaseId) => onImplemented({ use_case_id: useCaseId })}
    />
  );
}

// REQ-457: the MVP value panel on its own, with a measure prop driven by local state and a stand-in editor (one "Hold back" checkbox).
// step 'nomeasure' mounts it with measure undefined; step 'open-holdout' sets measure.open. The live spec is on window.__measureSpec.
const PANEL_SPEC = { money: { rule: 'gains', sign: { column: 'delta' }, currency: 'per_currency', value: { method: 'column', column: 'amount', currency: 'USD' } },
  kpi: { target: 'Churn rate' }, holdout: { enabled: false, share: 0.1 } };
function ValuePanelHarness({ step }) {
  const apiFetch = useMemo(() => makeApiFetch(AUTH), []);
  const apiPostJson = useMemo(() => makeApiPostJson(AUTH), []);
  const [spec, setSpec] = useState(PANEL_SPEC);
  window.__measureSpec = spec;
  const editor = (
    <label>
      <input type="checkbox" checked={Boolean(spec.holdout?.enabled)} onChange={(e) => setSpec((s) => ({ ...s, holdout: { ...s.holdout, enabled: e.target.checked } }))} />
      Hold back
    </label>
  );
  const measure = step === 'nomeasure' ? undefined : {
    rows: measureRows(spec), values: measureAnswersOf(spec), editor, open: step === 'open-holdout' ? 'holdout' : '',
    onKeep: (snapshot) => setSpec((s) => specWithMeasure(s, snapshot)),
  };
  return (
    <ThemeProvider>
      <MvpValuePanel uc={HARNESS_USE_CASE} sessionId={HARNESS_SESSION_ID} settings={SETTINGS} apiFetch={apiFetch} apiPostJson={apiPostJson} measure={measure} />
    </ThemeProvider>
  );
}
