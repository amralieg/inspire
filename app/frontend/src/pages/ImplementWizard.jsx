import { splitTechnical } from '../lib/plainText';
import Button from '../components/ui/Button';
import { permanentPickProblem } from '../lib/pickProblem';
import { withStartDeadline } from '../lib/startDeadline';
import { nameOfUseCase } from '../lib/useCaseFields';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { moneyPartsOf } from '../lib/moneyParts.js';
import { MEASURE_LABELS as MONEY_PART_LABEL, measureAnswersOf, measureRows, specSeededFromSaved, specWithMeasure } from '../lib/measureSettings.js';
import BuildChoice from '../components/BuildChoice';
import SamplesCopyMessage from '../components/SamplesCopyMessage';
import RequestAccessBar from '../components/RequestAccessBar';
import { fetchSavedAnswers } from '../lib/calculatedValue';
import { displayId } from '../../../shared/useCaseId.mjs';
import { defaultMoneyRule, moneySummaryOf } from '../lib/moneyDefaults.js';
import { valueEstimateOf } from '../lib/v130UseCase.js';
import UcIcon from '../components/UcIcon';
import { Check, Layers, PlusCircle, Building2, Pencil, ClipboardCheck, Zap, Settings2, Archive, Loader2, NotebookPen, X, ChevronLeft, ChevronRight, LayoutDashboard, Sparkles, AppWindow, Bell, Lock, UserRound, KeyRound, Sun, Moon, Play, CalendarClock, CalendarDays, Palette, Search, PanelLeft, PanelTop, LayoutGrid, BarChart3 } from 'lucide-react';
import ModalDialog from '../components/ModalDialog';
import OptionCards from '../components/OptionCards';
import DrawerShell from '../components/DrawerShell';
import VibesEditor, { VibePrevious } from '../components/VibesEditor';
import { MoneyRuleEditor } from '../components/MoneyRuleEditor.jsx';
import SourceTables from '../components/SourceTables';
import WaitingForAccess from '../components/WaitingForAccess';
import { tabPanel } from '../components/TabStrip';
import { tabKeys } from '../components/ui/Tabs';
import AppSample, { paletteVars, pv } from '../components/AppSample';
import { generationFolder, sharedFolderWarning } from '../lib/workspaceLinks';
import { catalogRow } from '../lib/useCaseFacets';
import { beginStartingBuild, endStartingBuild, insideMoveNote, startingBuild, subscribeStartingBuild, trackBuildSubmit, untilQueued } from '../lib/implementControl';
import {
  GENIE_CODE_OFF_TITLE,
  genieCodeOff,
  wizardSteps,
  APP_STORAGE_LABEL,
  PANEL_SECTIONS,
  contextSettings,
  IMPLEMENT_OUTPUTS,
  ALERT_TIER_HELP,
  ALERT_TIER_OPTIONS,
  ALERT_OPERATORS,
  ALERT_OPERATOR_WORDS,
  ALERT_THRESHOLD_BASES,
  ALERT_BASELINE_DIRECTIONS,
  baselineOperatorOk,
  FRESHNESS_OPTIONS,
  defaultResultTable,
  inspireSchemaResultTable,
  nameOrEmpty,
  RESULT_PLACES,
  resultPlaceOf,
  useCaseSchemaTags as schemaTagsOf,
  ownSchemaFallbackNote,
  ownSchemaGrantPermission,
  ownSchemaPickPermission,
  defaultSpecFromUseCase, NO_SCOPE_STEPS,
  specFromLatest,
  tablesOf,
  primaryTableOf,
  restoreTable,
  pickedTable,
  duplicateSourceNotice,
  revertLostSwaps,
  revertedSwapsText,
  removalBlocker,
  readinessScope,
  readinessText,
  countedFor,
  tooFewRowsText,
  dataMinimumBlocks,
  historyNeedOf,
  columnsReadOf,
  filterTablesOutside,
  withoutTableFilters,
  withChosenScope,
  groupPartColumns,
  scopeNarrowing,
  emptyScopeWarningOf,
  planLines,
  sharedHolding,
  sharedSource,
  takeOutText,
  editedNotebook,
  tableOfRef as refTable,
  columnOfRef as refColumn,
  withDecisionOwner,
  withBlanksFilled,
  cronInWords,
  cronProblem,
  alertTriggerText,
  sectionErrors,
  stepErrors,
  stepAsks,
  advancedWithErrors,
  freshnessOf,
  withFreshness,
  nextAppName,
  appRenamedText,
  widgetValueProblem,
  profileFieldProblem,
  initialStepId, BUILD_ADVANCED, BUILD_STANDARD, buildOfFocus, opensOnImpact,
  MEASURE_IMPACT_PARTS, impactPartOf, impactPartSummary,
  stepIndexOf,
  lostTablesText,
  missingSourcePick,
  SOURCE_REFUSED_REASON,
  sourceRequestObjects,
  ACCESS_CHECKING,
  accessCheckingText, buildNowDefaultsText, dataCheckingText,
  ACCESS_UNKNOWN,
  accessVerdictOf,
  NEW_APPS_ACCESS_ACTION,
  appGrantText,
  profileEstimate,
  costHint,
  PREFLIGHT_LABELS,
  checksFor,
  PROFILE_FIELDS,
  APP_NAME_RE,
  START_MVP_LABEL,
  RESET_ROLES_LABEL,
  BUILD_STEP_IDS,
  pickedSummary,
  APP_ACCESS_CHOICES,
  APP_ACCESS_NOTE,
  APP_ACCESS_POLICY_WHY,
  LAKEBASE_CHECKING,
  LAKEBASE_BUILD_WAIT,
  storageChecking,
  appBackendOf,
  appStorageText,
  sentSpec,
  editedWidgets,
  withFirstRunSaved,
  appWarehouseLabel,
  appWarehouseOf,
  withAppWarehouse,
  warehouseText,
  warehouseLabel,
  warehouseOptions,
  warehouseOptionText,
  warehouseStateNote,
  warehouseListNote,
  buildWarehouseNote,
  joinedWarehouseText,
  APP_OPTIONS,
  FEATURES_QUESTION,
  APP_EXPERIENCE_CHOICES,
  APP_EXPERIENCE_DEFAULT,
  APP_EXPERIENCE_QUESTION,
  experienceDefault,
  APP_SCREENS,
  APP_NO_DOWNLOADS,
  APP_REFRESH_NOTE,
  REPLACE_EDITS_QUESTION,
  REPLACE_EDITS_CHOICES,
  PER_USER_REASON,
  APP_STYLES,
  APP_LAYOUTS,
  APP_THEMES,
  joinedAppText,
  joinsApp,
  APP_NEXT_NOTE,
  lookLabel,
  lookText,
  APP_LOOK_TABS,
  APP_SAMPLE_NOTE,
  APP_CHARTS_NOTE,
  APP_CHARTS_MIN,
  APP_CHARTS_MIN_NOTE,
  APP_CHARTS_RESET,
  APP_CHART_KINDS,
  APP_TREND_NO_DATE,
  APP_PAGES_NOTE,
  APP_ALWAYS_ON,
  appInputDates,
  appChartsOf,
  appChartsPicked,
  appChartPickText,
  appScreensOf,
  withAppChart,
  withInspireCharts,
  withAppPage,
  appPagesOf,
  LAKEVIEW_STYLE_NOTE,
  RESULT_TABLE_MOVE_NOTE,
  MERGE_OUTPUTS,
  resultTableParts,
  resultTableShortName,
  withResultTable,
  withOutput,
  withAppAccess,
  withAppOption,
  withAppLook,
  appOptionShown,
  mergeTargetOf,
  withMergeTarget,
  withPlacementDefault,
  withNewApp,
  newAppPlacementBlock,
  appPlacementChoices,
  placementMemoryText,
  APP_OWN_PLACEMENTS,
  APP_INSIDE,
  APP_INSIDE_PLACEMENT,
  APP_PLACE_WAITING,
  INSIDE_WAREHOUSE_LABEL,
  INSIDE_WAREHOUSE_TOGGLE,
  INSIDE_WAREHOUSE_PROBLEM,
  insideInspire,
  withHeldApp,
  APP_PLACEMENT_DEFAULT,
  domainOf,
  caseAppNameOf,
  heldAssets,
  goneAssetText,
  mergeTargetText,
  withCollectedVibes,
  collectedVibesText,
  vibesProblem,
  vibePreviousProblem,
  vibePreviousChoices,
  builtVersion, liveVersionForVibes, liveAppVersion,
  VIBES_STEP_TITLE,
  VIBES_STEP_NOTE,
  vibesSkippedText,
  modelNameOf,
  preflightParams,
  splitList,
  APP_OWNERS_LABEL,
  APP_OWNERS_HELP,
  HOLDOUT_LABEL,
  HOLDOUT_BLURB,
  HOLDOUT_MIN_PERCENT,
  HOLDOUT_MAX_PERCENT,
  holdoutOf,
  holdoutPercentText,
  holdoutProblems,
  withHoldout,
  withHoldoutPercent,
  outputBlocks,
  appAccessRefusalOf,
  appInputsKey,
  droppedOutputs,
  withoutUnavailableOutputs,
  FRESH_HELP,
  FRESH_LABEL,
  withClears,
  withDigest,
  grainCheck,
  entityKeyOptions,
  withEntityKey,
  keptDefaultsText,
  genieNotebookRequest,
  checkCallRefused,
  skippedAsksText,
  withAppLookDefaults,
  withoutMissingRoles,
  uncountedReadiness,
  outputUncheckedText,
  DELIVERY_LABEL,
  APP_CARD,
  withFixedApp,
  OPTIONAL_OUTPUTS,
  RUN_IT_TITLE,
  APP_ACCESS_QUESTION,
  USE_CASE_DETAILS_LABEL,
  BUILD_NOW_LABEL,
  CHANGE_LABEL,
  builtSentence,
  DELIVERY_QUESTION,
  resultTableProblems,
  dataFilterProblems,
  REBUILD_AS_IS_NOTE,
  rebuildNeedsChoice,
  withMoneyRule,
  BUILD_IT_LABEL,
  mergeSwaps,
  swapParts,
  BACK_TO_SUMMARY,
  SUMMARY_STEP,
  nextStepAfter,
  APP_LOOK_DEFAULT,
  APP_READ_ACTION,
  APP_READS_CHECK,
  PRINCIPAL_KINDS, principalSearchUrl,
} from '../lib/implementWizard';
import { raisePermissions } from '../lib/permissionBus';
import {
  bestBuild, bestAppAccess, bestHeldApp, bestAppOption, bestAppPolicy, bestAppTarget, bestFreshness, bestHoldout, bestKpi, bestLook,
  bestOutput, bestReplaceEdits, isBest,
  bestResultPlace, oneBestPerStep, resultPlaceBlocks,
} from '../lib/recommended';
import Recommended, { BestOf } from '../components/Recommended';
import { counted } from '../lib/plural';
import { personalColumn } from '../lib/personalColumns';
import { PLACE_RIGHTS, placeNameProblem } from '../lib/tableName';
import { BlockedReason, ClearsChoice, DigestChoice, RowSubjectCheck } from '../components/WizardStickParts';
import TechnicalDetails, { PlainMessage } from '../components/TechnicalDetails';
import { AppReadAccess, GrantList } from '../components/AppReadAccess';
import { placeholderWords } from '../lib/placeholderWords';
import {
  KPI_CHANGE_NOTE, KPI_INSPIRE_PICKS, KPI_NONE_YET, KPI_PICK_RULE, kpiKey, kpiOptionLabel, kpiTargetOf, kpiTargetOptions, kpiTargetProblems, trackedKpiOf,
  trackedKpiText, withKpiTarget,
} from '../lib/targetKpi';
import {
  SETTINGS_ON_THEIR_STEP, isSettingWidget, settingsModelOf, withSetting,
} from '../lib/useCaseSettings';
import ScopeSettings, { GroupingChosen } from '../components/ScopeSettings';
import Advanced from '../components/Advanced';
import CatalogPicker from '../components/CatalogPicker';
import { PROFILE_WAITING, noMainTableText, useScopeProfiles } from '../lib/groupingProfile';
import { fieldOf } from '../lib/useCaseFields.js';
import { chosenScopeParam, chosenTableScopes, normalizeTableScope, rowFilterText, scopeEntryOf, tableScopeSummary, wholeTableScopes, withoutTableRow } from '../lib/tableScope';
import MvpValuePanel from '../components/MvpValuePanel';
import { DRAFT_BACK_NOTE, DRAFT_START_OVER, clearWizardDraft, readBuildChoice, readWizardDraft, writeBuildChoice, draftStampOf, wizardDraftKey, writeWizardDraft } from '../lib/wizardDraft';
import {
  FIRST_RUN_TITLE, FIRST_RUN_LABEL, GROUPING_EXAMPLE, GROUPING_PICK, GROUPING_TITLE, RUN_SCOPE_UNRECORDED_HIDDEN, builtFirstRunOf, deepGrouping, groupingChosenBy, isFirstRunSetting, isGroupingSetting, isScopeSetting,
  latestRunScope, recordGroupsValue, scopeChanges, scopeStepsOf, scopeValues,
  withGroupingDefault, withScopeDefaults, GROUP_BY, groupingChoices, groupingCount, groupingCountText, groupingOf, firstRunSummaryText,
  withScopedRows,
  scopedGroupRows,
} from '../lib/runScope';
import BusyNote from '../components/BusyNote';
import WizardStepper from '../components/WizardStepper';

const CARD_CONTROL_SELECTOR = 'label,input,button,a,select,textarea,[role="radio"],[role="checkbox"],[role="button"]';
const ICONS = { notebook: NotebookPen, dashboard: LayoutDashboard, genie_space: Sparkles, app: AppWindow, alert: Bell };
const ASSET_NOUNS = { dashboard: 'a dashboard', genie_space: 'a Genie Agent', app: 'an App', alert: 'an alert' };
const ACCESS_ICONS = { user: UserRound, sp: KeyRound };
const NO_WIDGET_GROUPS = { business: [], model: [], ai: [], extras: [], extras_kept_default: [] };
const COLUMN_ROLES = ['entity_id', 'event_date', 'measure', 'label', 'segment'];
const ALL_FEATURES = { apps: true, genie_spaces: true, alerts: true };
const TILE_CHECKS = { app: ['app_access', 'apps'], genie_space: ['genie_spaces'], alert: ['alerts'] };
const PLACE_CHECKS = ['app_name'];
const CHOOSE_CHECKS = ['genie_code'];

function withProfileDefaults(spec, profile, defaults = withScopeDefaults) {
  const read = scopeValues((name) => spec.config.widgets?.[name]);
  const before = deepGrouping(profile).length ? withGroupingDefault(read, profile, spec.config.widgets?.[GROUP_BY]) : read;
  const after = defaults(before, profile);
  return scopeChanges(before, after).reduce((next, name) => withSetting(next, { name, source: 'widget' }, after[name]), spec);
}
const ACCESS_CHECKS = ['app_warehouse'];
const TILE_CHECK_KEYS = [...Object.values(TILE_CHECKS).flat(), ...PLACE_CHECKS, ...ACCESS_CHECKS];

const rowWithCard = (card, row) => ({ ...(card || {}), ...(row || {}) });

const failureReasonOf = (error) => {
  const plain = splitTechnical(error?.message).plain.replace(/[.\s]+$/, '');
  return plain ? `Reason: ${plain}.` : '';
};

function Field({ label, children }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-bold uppercase tracking-[0.18em] text-text-tertiary">{label}</span>
      {children}
    </label>
  );
}

const inputFrame = 'border border-border rounded-md bg-surface text-text-primary glow-focus';
const inputBase = `px-2.5 py-2 text-sm ${inputFrame}`;
const inputCls = `w-full ${inputBase}`;

function ListInput({ value, separator, onChange, multiline = false, ...props }) {
  const list = Array.isArray(value) ? value : [];
  const joined = list.join(separator === ',' ? ', ' : separator);
  const [text, setText] = useState(joined);
  const shown = JSON.stringify(splitList(text, separator)) === JSON.stringify(list) ? text : joined;
  const change = (e) => {
    setText(e.target.value);
    onChange(splitList(e.target.value, separator));
  };
  return multiline ? <textarea dir="auto" {...props} value={shown} onChange={change} /> : <input dir="auto" {...props} value={shown} onChange={change} />;
}

function ProfileInput({ spec, path, onChange }) {
  const [section, name] = path.split('.');
  const value = spec.config.profiles[section]?.[name] ?? '';
  const problem = profileFieldProblem(path, value);
  return (
    <Field label={`${PROFILE_FIELDS[path].label} (${PROFILE_FIELDS[path].allowed})`}>
      <input dir="auto" className={inputCls} value={value} onChange={(e) => onChange(section, { ...spec.config.profiles[section], [name]: e.target.value })} />
      {problem && <p className="text-xs text-error-fg">{problem}</p>}
    </Field>
  );
}

function WidgetInput({ widget, value, endpoints, onChange }) {
  const problem = value === undefined ? '' : widgetValueProblem(widget.name, value, widget.allowed);
  const allowed = widget.allowed || (widget.type === 'dropdown' ? 'one of the listed choices' : 'any value');
  let input;
  if (widget.name === 'ai_endpoint') {
    input = (
      <select className={inputCls} value={value ?? widget.default ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value={widget.default || ''}>{widget.default || 'Pick an endpoint'}</option>
        {endpoints.filter((e) => e.name !== widget.default).map((e) => <option key={e.name} value={e.name}>{e.name}</option>)}
      </select>
    );
  } else if (widget.type === 'dropdown' && (widget.choices || []).length) {
    input = (
      <select className={inputCls} value={value ?? widget.default ?? ''} onChange={(e) => onChange(e.target.value === widget.default ? '' : e.target.value)}>
        {widget.choices.map((choice) => <option key={choice} value={choice}>{choice}</option>)}
      </select>
    );
  } else {
    input = <input dir="auto" className={inputCls} value={value ?? ''} placeholder={widget.default ?? ''} onChange={(e) => onChange(e.target.value)} />;
  }
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-mono text-xs text-text-primary">{widget.name}</span>
        <span className="text-xs text-text-tertiary">
          default {widget.default === '' || widget.default == null ? 'empty' : widget.default} · allowed {allowed}
        </span>
      </div>
      {input}
      {widget.label && <p className="text-xs text-text-secondary">Used for: {widget.label}</p>}
      {problem && <p className="text-xs text-error-fg">{problem}</p>}
    </div>
  );
}

function FoldLine({ label, what, summary, onOpen }) {
  return (
    <div className="border-t border-border pt-3 flex items-start justify-between gap-3">
      <p data-fold-line={label} className="text-[12px] text-text-secondary min-w-0"><span className="font-semibold text-text-primary">{label}: </span>{summary}</p>
      <button data-variant="secondary" type="button" data-fold-open="" aria-expanded={false} aria-label={`${CHANGE_LABEL} ${what}`} onClick={onOpen}
        className="inline-flex min-h-6 shrink-0 items-center text-xs font-medium text-db-red-fg hover:underline glow-focus">
        {CHANGE_LABEL}
      </button>
    </div>
  );
}

function SettingRow({ label, value, children, changeLabel = label, help = '', defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div data-setting={label} className="border-t border-border pt-2 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12px] text-text-secondary min-w-0"><span className="text-text-tertiary">{label}:</span> <span className="text-text-primary">{value}</span>{help && <span className="block text-xs text-text-tertiary">{help}</span>}</p>
        <button data-variant="secondary" type="button" aria-expanded={open} aria-label={`${open ? 'Close' : CHANGE_LABEL} ${changeLabel}`} onClick={() => setOpen((v) => !v)}
          className="inline-flex min-h-6 shrink-0 items-center text-xs font-medium text-db-red-fg hover:underline glow-focus">
          {open ? 'Close' : CHANGE_LABEL}
        </button>
      </div>
      {open && <div className="space-y-2">{children}</div>}
    </div>
  );
}

function CheckLine({ check, label }) {
  return (
    <div className={`text-xs ${check.ok ? 'text-success-fg' : 'text-error-fg'}`}>
      <PlainMessage text={`${label}: ${check.detail}`} className="text-xs" />
      {check.warn && <span className="block text-warning-fg">{check.warn}</span>}
    </div>
  );
}


const WIZARD_LOAD_TIMEOUT_MS = 20000;

export default function ImplementWizard({
  uc,
  sessionId,
  settings,
  discoveryType,
  apiFetch,
  apiPostJson,
  onClose,
  onImplemented,
  onOpenBuild = null,
  focus = null,
  live = null,
}) {
  const warehouseId = settings.warehouseId;
  const inspireDatabase = settings.inspireDatabase;
  const [mode, setMode] = useState('mvp');
  // REQ-457a: the choice made on the first step is remembered per use case; Standard is the default, a focus on an Advanced-only step needs Advanced.
  const remembered = useRef(null);
  if (remembered.current === null) {
    const first = defaultSpecFromUseCase(uc, { warehouseId, inspireDatabase, sessionId });
    remembered.current = { ctx: { host: settings.databricksHost, inspireDatabase, sessionId, useCaseId: first.use_case_id } };
    remembered.current.choice = readBuildChoice(remembered.current.ctx);
  }
  const [build, setBuild] = useState(() => buildOfFocus(focus) || remembered.current.choice || BUILD_STANDARD);
  const [step, setStep] = useState(() => (focus?.step ? initialStepId(focus, 'mvp', null, { ...NO_SCOPE_STEPS, build }) : remembered.current.choice ? 'delivery' : 'how'));
  const [backToSummary, setBackToSummary] = useState(false);
  const [visited, setVisited] = useState([]);
  const [spec, setSpec] = useState(() => defaultSpecFromUseCase(uc, { warehouseId, inspireDatabase, sessionId }));
  const sameCheckSpecs = useRef(new WeakSet());
  const sameCheck = (prev, next) => { if (next !== prev) sameCheckSpecs.current.add(next); return next; };
  const [context, setContext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadTry, setLoadTry] = useState(0); // REQ-E2E-02: a context read that never answers ends in a plain error with Try again
  const [loadStalled, setLoadStalled] = useState(false);
  const [errors, setErrors] = useState([]);
  const [waitingTables, setWaitingTables] = useState([]);
  const [attempted, setAttempted] = useState({ data: false, delivery: false });
  const [checking, setChecking] = useState('');
  const [advanced, setAdvanced] = useState({ data: false, results: false, fresh: false, delivery: false, app_place: false, app_access: false, app_options: false, app_pages: false, summary: false });
  const [details, setDetails] = useState(false);
  const [moneyPart, setMoneyPart] = useState(0);
  // REQ-457: an old Measure link opens the value dialog on Build with the section in Edit, on the part it names.
  const MEASURE_LINKS = ['measure', 'stake', 'money'];
  const [measureOpen, setMeasureOpen] = useState(() => (MEASURE_LINKS.includes(focus?.step) || opensOnImpact(focus) ? impactPartOf(focus) || 'method' : ''));
  const [measureKey, setMeasureKey] = useState(0);
  const [lookView, setLookView] = useState({ tab: 'style', page: 'fix' });
  const toggleAdvanced = (id) => setAdvanced((prev) => ({ ...prev, [id]: !prev[id] }));
  const [columnsByTable, setColumnsByTable] = useState({});
  const [tagNotes, setTagNotes] = useState({});
  const [columnsErrors, setColumnsErrors] = useState({});
  const [preflight, setPreflight] = useState(null);
  const [preflightError, setPreflightError] = useState('');
  const [checksBusy, setChecksBusy] = useState(false);
  const [checkSeconds, setCheckSeconds] = useState(0);
  useEffect(() => {
    if (!checksBusy) { setCheckSeconds(0); return undefined; }
    const started = Date.now();
    const timer = setInterval(() => setCheckSeconds(Math.round((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [checksBusy]);
  // REQ-345: when the data check started (0 when none runs), and the seconds it has run.
  const [dataCheckAt, setDataCheckAt] = useState(0);
  const [dataCheckSeconds, setDataCheckSeconds] = useState(0);
  useEffect(() => {
    if (!dataCheckAt) { setDataCheckSeconds(0); return undefined; }
    const timer = setInterval(() => setDataCheckSeconds(Math.round((Date.now() - dataCheckAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [dataCheckAt]);
  const [outputCheck, setOutputCheck] = useState(null);
  // True once Next has run the write check: from then on the check re-runs when its inputs change (see writeCheckKey).
  const writeCheckRun = useRef(false);
  const [dropped, setDropped] = useState([]);
  const [busy, setBusy] = useState(false);
  // REQ-457: while the build start is answered the dialog is out of the way, so the progress behind it shows; a failed start brings it back with the reason.
  const submitted = useRef(false);
  // RC7W-W6-01: the build page ends the starting cover once it shows the queued build; the dialog then closes, the answer may still be minutes away.
  useEffect(() => subscribeStartingBuild(() => { if (submitted.current && !startingBuild()) onClose(); }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [plan, setPlan] = useState(null);
  const [planError, setPlanError] = useState('');
  const [appUnreadable, setAppUnreadable] = useState(null);
  const [appGrant, setAppGrant] = useState(null);
  const [granting, setGranting] = useState(false);
  const [grantRound, setGrantRound] = useState(0);
  const [newAppsGrant, setNewAppsGrant] = useState(null);
  const [planShared, setPlanShared] = useState(null);
  const notebookFolder = generationFolder({
    generationPath: context?.generation_path, notebookPath: settings.notebookPath, businessName: context?.business_name,
  });
  const folderWarning = sharedFolderWarning(notebookFolder);
  const [notice, setNotice] = useState(() => lostTablesText(focus?.missingTables));
  const [collectedNote, setCollectedNote] = useState('');
  const [missingTables, setMissingTables] = useState(() => focus?.missingTables || []);
  const lostReason = (table) => missingTables.find((m) => String(m.table).toLowerCase() === table.toLowerCase())?.reason;
  const [changing, setChanging] = useState({});
  const [swaps, setSwaps] = useState({});
  const [swapsWhy, setSwapsWhy] = useState({});
  const [readiness, setReadiness] = useState(null);
  const [checkNotes, setCheckNotes] = useState({});
  const [principalQ, setPrincipalQ] = useState('');
  const [principals, setPrincipals] = useState([]);
  const [principalKind, setPrincipalKind] = useState('group');
  const [endpoints, setEndpoints] = useState([]);
  const [destinations, setDestinations] = useState(null);
  const [destinationsError, setDestinationsError] = useState('');
  const [targets, setTargets] = useState(null);
  const [targetsError, setTargetsError] = useState('');
  const [look, setLook] = useState(null);
  const [lookError, setLookError] = useState('');
  const [lakebase, setLakebase] = useState(null);
  const [rebuildAsIs, setRebuildAsIs] = useState(false);
  const [warehouses, setWarehouses] = useState(null);
  const [warehousesError, setWarehousesError] = useState('');
  const [catalogs, setCatalogs] = useState(null);
  const [catalogsCut, setCatalogsCut] = useState(false);
  const [catalogsError, setCatalogsError] = useState('');
  const [schemas, setSchemas] = useState({});
  const onTargetsRetry = () => { setTargetsError(''); setTargets(null); };
  const onWarehousesRetry = () => { setWarehousesError(''); setWarehouses(null); };
  const onLookRetry = () => { setLookError(''); setLook(null); };
  const onDestinationsRetry = () => { setDestinationsError(''); setDestinations(null); };
  const onCatalogsRetry = () => { setCatalogsError(''); setCatalogs(null); };
  const onSchemasRetry = (catalog) => setSchemas((prev) => {
    const { [catalog]: _dropped, ...rest } = prev;
    return rest;
  });
  const [ownSchema, setOwnSchema] = useState(null);
  const [schemaJob, setSchemaJob] = useState(null);
  const [placeNote, setPlaceNote] = useState('');
  const bodyRef = useRef(null);
  const groupingDefaulted = useRef(false);
  const accessDefaulted = useRef(false);
  const appNameTyped = useRef(false);
  const [appRenamed, setAppRenamed] = useState(null);
  const [lastNameShown, setLastNameShown] = useState(false);
  const [appNameRefusal, setAppNameRefusal] = useState(null);
  const [placeSet, setPlaceSet] = useState('');
  const [draftBack, setDraftBack] = useState(false);
  const [dataChoice, setDataChoice] = useState(null);
  const draftStamp = useRef('');
  const touched = useRef(false);
  const loadedSpec = useRef(null);
  const draftKey = useMemo(() => wizardDraftKey({ host: settings.databricksHost, inspireDatabase, sessionId, useCaseId: spec.use_case_id }),
    [settings.databricksHost, inspireDatabase, sessionId, spec.use_case_id]);
  const settingsModel = useMemo(() => settingsModelOf(context?.history), [context?.history]);
  const alertOn = Boolean(spec.outputs.alert);
  const everySetting = useMemo(() => contextSettings(context, { outputs: { alert: alertOn } }), [context, alertOn]);
  const ucRow = useMemo(() => rowWithCard(uc, context?.use_case), [uc, context?.use_case]);
  const primaryOriginal = primaryTableOf(ucRow);
  const primaryChosen = spec.data.tables[primaryOriginal] || primaryOriginal;
  const scopeProfile = useScopeProfiles({ apiPostJson, inspireDatabase, sessionId, useCaseId: spec.use_case_id, warehouseId, enabled: mode === 'mvp',
    groupBy: spec.config.widgets?.[GROUP_BY], defaultGrouping: true, table: primaryChosen, tableScope: chosenScopeParam(spec.data),
    noMainTable: tablesOf(ucRow).length ? '' : noMainTableText(nameOfUseCase(ucRow)) });
  const builtFirstRun = builtFirstRunOf(settingsModel);
  const firstRunUnrecorded = useMemo(() => latestRunScope(context?.latest).unrecorded, [context?.latest]);
  const ranBefore = builtFirstRun || Boolean(context?.latest && context.latest.status !== 'failed');
  const scopeSteps = scopeStepsOf(scopeProfile.state, scopeProfile.profile, ranBefore);
  const scopeSettingList = useMemo(() => everySetting.filter(isScopeSetting), [everySetting]);
  const settingsFor = useCallback((scope, read) => everySetting.filter((s) => !(isGroupingSetting(s) && (scope.grouping || read))
    && !(isFirstRunSetting(s) && scope.firstRun)), [everySetting]);
  const profileRead = scopeProfile.state === 'ready';
  const settingsList = useMemo(() => settingsFor(scopeSteps, profileRead), [settingsFor, scopeSteps.grouping, scopeSteps.firstRun, profileRead]); // eslint-disable-line react-hooks/exhaustive-deps
  // REQ-418: the identity choice shows for a source with a row filter or column mask, and under Advanced settings once the App is built (editing).
  const policied = (context?.app_policy_tables || []).length > 0;
  const stepScope = useMemo(() => ({ ...scopeSteps, settings: settingsList.length > 0, policied, editing: Boolean(context?.latest), build }), [scopeSteps.grouping, scopeSteps.firstRun, settingsList.length, policied, context?.latest, build]); // eslint-disable-line react-hooks/exhaustive-deps
  const steps = wizardSteps(mode, spec, stepScope);
  const stepIndex = stepIndexOf(steps, step);
  const stepId = steps[stepIndex].id;
  const shows = (panel) => steps[stepIndex].panels.includes(panel);
  const moneyParts = [...(spec.money?.off ? ['off'] : moneyPartsOf(spec.money?.rule)), ...MEASURE_IMPACT_PARTS];
  const moneyActive = Math.min(moneyPart, moneyParts.length - 1);
  // The money reads are cached per request, so a section that remounts reads its rates and preview once, not again.
  const postRef = useRef(apiPostJson);
  postRef.current = apiPostJson;
  const moneyReads = useRef(new Map());
  // Literal route strings, so the demo walk records each money call it answers.
  const moneyRead = (route) => (body) => {
    const key = `${route}:${JSON.stringify(body)}`;
    if (!moneyReads.current.has(key)) {
      moneyReads.current.set(key, postRef.current(route, body).catch((err) => { moneyReads.current.delete(key); throw err; }));
    }
    return moneyReads.current.get(key);
  };
  const moneyApi = useRef(null);
  // The money previews read their tables through the Data Filters of this use case's session, so they name the session like the profile does.
  // The previews read the Table Scope the Data step shows (REQ-389), so a preview matches the build.
  const withSession = (body) => ({ ...body, inspire_database: inspireDatabase, warehouse_id: warehouseId, session_id: String(sessionId), use_case_id: spec.use_case_id,
    table_scope: chosenScopeParam(spec.data) });
  moneyApi.current = { currencies: (body) => moneyRead('/api/money/currency-rates')(withSession(body)), preview: (body) => moneyRead('/api/money/value-preview')(withSession(body)), describe: (body) => postRef.current('/api/money/describe-value', body) };
  // Folding sections: a step with several panels shows one open section at a time, in panel order.
  const [openFold, setOpenFold] = useState(null);
  const foldPanels = steps[stepIndex].panels;
  const foldActive = foldPanels.includes(openFold) ? openFold : foldPanels[0];
  const isOpenSection = (panel) => foldPanels.length < 2 || foldActive === panel;
  // A section that holds an Advanced block opens with that block already open, so one click shows its content.
  const FOLD_ADVANCED = { fresh: 'fresh', app_features: 'app_options', app_pages: 'app_pages' };
  const openFoldSection = (panel) => {
    setOpenFold(panel);
    if (FOLD_ADVANCED[panel]) setAdvanced((prev) => ({ ...prev, [FOLD_ADVANCED[panel]]: true }));
    if (panel === 'results') setDataChoice('results');
  };
  const foldLine = (panel, label, summary) => (shows(panel) && !isOpenSection(panel)
    ? <FoldLine key={panel} label={label} what={label} summary={summary} onOpen={() => openFoldSection(panel)} /> : null);
  useEffect(() => { setOpenFold(null); }, [stepId]);
  // Every MVP gets a money rule without input: the default is the amount the rule computes per flagged record when the use case states one, else the amount column of its table (or each record once) in USD.
  // REQ-435: the answers a person gave in Calculate on the card live on the server; they are the starting point, so Build starts from them.
  const [saved, setSaved] = useState({ loaded: false, answers: null });
  useEffect(() => {
    if (mode !== 'mvp') return undefined;
    let live = true;
    fetchSavedAnswers(settings?.showcase ? null : apiFetch, { inspireDatabase, warehouseId, sessionId }).then((all) => {
      if (live) setSaved({ loaded: true, answers: all[spec.use_case_id]?.answers || null });
    });
    return () => { live = false; };
  }, [mode, apiFetch, inspireDatabase, warehouseId, sessionId, spec.use_case_id, settings?.showcase]);
  useEffect(() => {
    if (mode !== 'mvp' || spec.money || scopeProfile.state === 'loading' || !saved.loaded) return;
    const answers = saved.answers;
    setSpec((prev) => (prev.money ? prev : specSeededFromSaved(prev, answers, answers?.money ? null : defaultMoneyRule(scopeProfile.profile, Boolean(valueEstimateOf(uc))))));
  // A whole-spec set (the context load, a draft, Start over) can land in the same render as this seed and drop it; spec.money is then undefined
  // before and after, so keying on spec.money alone never re-ran this and Build stayed off. Keyed on the spec, every replacement re-seeds.
  }, [mode, spec, scopeProfile.state, scopeProfile.profile, saved, uc]);
  // The part a link opens the value dialog on: the money decision to show first (the dialog's editor clears the link once it has mounted).
  useEffect(() => {
    if (!measureOpen) return;
    setMoneyPart(Math.max(0, moneyParts.indexOf(measureOpen === 'impact' ? 'kpi' : measureOpen)));
  }, [measureOpen, measureKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const resultsOn = shows('results');
  useEffect(() => {
    if (!context || !scopeSteps.grouping || context.latest || groupingDefaulted.current) return;
    groupingDefaulted.current = true;
    setSpec((prev) => withProfileDefaults(prev, scopeProfile.profile, withGroupingDefault));
  }, [scopeSteps.grouping, context, scopeProfile.profile]);
  const lastStep = stepIndex === steps.length - 1;
  // REQ-344: the steps between this one and Review & build, which the early Build button submits with their defaults.
  const defaultsLine = buildNowDefaultsText(steps.slice(stepIndex + 1, steps.length - 1).map((x) => x.label));
  const scopeReady = scopeProfile.state !== 'loading';
  // REQ-389: the Table Scope the build reads is the Discover run's, unless the person chose on the Data step.
  const carriedScope = context?.table_scope || {};
  const dataScope = chosenTableScopes(spec.data, carriedScope);
  const setDataScope = (scopes) => setSpec((prev) => withChosenScope(prev, scopes));
  const forecastDateFallback = /forecast/i.test(fieldOf(ucRow, 'Analytics Technique', 'analytics_technique')) ? String(scopeProfile.profile?.time_column || '').trim() : '';
  const scopeNow = readinessScope(spec, ucRow, dataScope, forecastDateFallback);
  const scopeKey = JSON.stringify(scopeNow);
  const readCounted = countedFor(readiness, scopeNow);
  const scopeCounted = Boolean(readCounted);
  const narrowed = scopeNarrowing(scopeNow).length > 0;
  const scopeCount = scopeCounted ? Number(readCounted.row_count) : null;
  const scopeGroups = scopeCounted ? readCounted.groups || null : null;
  const scopedProfile = narrowed ? withScopedRows(scopeProfile.profile, scopeCount, scopeGroups) : scopeProfile.profile;
  const scopedFirstRun = narrowed && scopeProfile.firstRun ? { ...scopeProfile.firstRun, profile: withScopedRows(scopeProfile.firstRun.profile, scopeCount, scopeGroups) } : scopeProfile.firstRun;
  const tooFewRows = tooFewRowsText(readCounted);

  const q = useMemo(() => {
    const p = new URLSearchParams({
      inspire_database: inspireDatabase,
      warehouse_id: warehouseId,
      session_id: String(sessionId),
      use_case_id: spec.use_case_id,
    });
    return p.toString();
  }, [inspireDatabase, warehouseId, sessionId, spec.use_case_id]);

  // The result table is the build's own output: the context verdict must skip it, so the wizard names it. Once loaded, the current
  // swaps and removals go too, so a re-read checks the sources the build reads now (RC11-D-01, REQ-042).
  const contextQ = `${q}&result_table=${encodeURIComponent(spec.config?.result_table || '')}${context ? `&data=${encodeURIComponent(JSON.stringify({ tables: spec.data.tables || {}, removed_tables: spec.data.removed_tables || [] }))}` : ''}`;

  const patch = (path, value) => {
    setSpec((prev) => {
      const next = { ...prev };
      const parts = path.split('.');
      let cur = next;
      for (let i = 0; i < parts.length - 1; i += 1) {
        const key = parts[i];
        cur[key] = Array.isArray(cur[key]) ? [...cur[key]] : { ...(cur[key] || {}) };
        cur = cur[key];
      }
      cur[parts[parts.length - 1]] = value;
      return next;
    });
  };

  const loadSwaps = useCallback(async (table) => {
    const post = (part, body) => apiPostJson(`/api/inspire/implement/swaps?${q}${part ? `&part=${part}` : ''}`, body);
    try {
      await swapParts(post, table, (list, why) => {
        setSwaps((prev) => ({ ...prev, [table]: mergeSwaps(prev[table], list) }));
        if (why !== null) setSwapsWhy((prev) => ({ ...prev, [table]: why }));
      });
    } catch (e) {
      setSwaps((prev) => ({ ...prev, [table]: prev[table] || [] }));
      setErrors([e.message]);
    }
  }, [apiPostJson, q]);

  const searchTable = useCallback(async (original, table) => {
    const data = await apiFetch(`/api/inspire/implement/table-lookup?${q}&source=${encodeURIComponent(original)}&table=${encodeURIComponent(table)}`);
    return data;
  }, [apiFetch, q]);

  useEffect(() => {
    let cancelled = false;
    // A slow read shows the stall note with Try again, but keeps waiting: a late answer still opens the wizard (C47-CUJ-C-F01).
    const stall = setTimeout(() => { setLoadStalled(true); setLoading(false); }, window.__wizardLoadTimeoutMs || WIZARD_LOAD_TIMEOUT_MS);
    (async () => {
      try {
        const data = await apiFetch(`/api/inspire/implement/context?${contextQ}`);
        if (cancelled) return;
        clearTimeout(stall);
        setLoadStalled(false);
        setContext(data);
        if (genieCodeOff(data.features)) setMode('notebook');
        setAppUnreadable(data.app_unreadable || null);
        const row = rowWithCard(uc, data.use_case);
        const fallback = defaultSpecFromUseCase(row, {
          warehouseId,
          inspireDatabase,
          sessionId,
          owner: data.me?.username,
          businessName: data.business_name,
        });
        if (data.own_schema?.table) fallback.config.result_table = data.own_schema.table;
        setOwnSchema(data.own_schema || null);
        if (data.own_schema?.place === 'own' && !data.own_schema.create && data.own_schema.table) {
          const own = resultTableParts(data.own_schema.table);
          apiPostJson(`/api/inspire/implement/create-schema?${q}`, {
            catalog: own.catalog, schema: own.schema, tags: schemaTagsOf({ sessionId, useCaseId: fallback.use_case_id, businessName: data.business_name, inspireDatabase }),
          }).then((made) => {
            if (cancelled) return;
            if ((made.warnings || []).length) setPlaceNote((made.warnings || []).join(' '));
            setGrantRound((n) => n + 1);
          }).catch(() => {});
        }
        setPlaceNote(data.latest ? '' : data.own_schema?.note || '');
        const missing = [...(focus?.missingTables || []), ...(data.missing_tables || [])]
          .filter((m, i, all) => all.findIndex((o) => String(o.table).toLowerCase() === String(m.table).toLowerCase()) === i);
        const { spec: kept, reverted } = revertLostSwaps(specFromLatest(data.latest, fallback, data.assets), row, missing);
        const collected = withCollectedVibes(kept, focus?.collected);
        const next = collected.spec;
        if (!next.config.warehouse_id) next.config.warehouse_id = warehouseId;
        setSpec((prev) => (next.money || !prev.money ? next : { ...next, money: prev.money })); // a saved plan's money wins; the default rule that landed before this load is only the fallback
        setMissingTables(missing);
        const focusBuild = buildOfFocus(focus) || remembered.current.choice || BUILD_STANDARD;
        const loadScope = { ...NO_SCOPE_STEPS, editing: Boolean(data.latest), build: focusBuild };
        if (['review', 'summary', 'vibes', 'settings', 'app', 'app_pages', 'app_place', 'app_access', 'app_features', 'app_storage', 'app_look', 'run', 'measure', 'stake', 'money', 'fresh'].includes(focus?.step) || opensOnImpact(focus)) setStep(initialStepId(focus, 'mvp', next, loadScope));
        // A remembered Standard choice while changing a built use case goes straight to Build.
        else if (!focus?.step && remembered.current.choice === BUILD_STANDARD && data.latest) setStep(SUMMARY_STEP.id);
        loadedSpec.current = next;
        draftStamp.current = draftStampOf(data.use_case, data.latest);
        const draft = readWizardDraft(draftKey, draftStamp.current);
        if (draft) {
          groupingDefaulted.current = true;
          accessDefaulted.current = true;
          const drafted = withBlanksFilled(draft.spec, fallback);
          setSpec(drafted.money ? withMoneyRule(drafted, drafted.money) : drafted);
          if (draft.spec.outputs?.app) setPlaceSet('person');
          // A draft from before REQ-457 has no choice and may hold a Measure step: its Advanced-only step needs Advanced, Measure is now Build.
          setBuild(draft.build || buildOfFocus({ step: draft.step }) || remembered.current.choice || BUILD_STANDARD);
          if (!focus?.step) setStep(draft.step === 'stake' ? SUMMARY_STEP.id : draft.step);
          setVisited(draft.visited);
          setDraftBack(true);
        }
        if (focus?.add) setSpec((prev) => withOutput(prev, focus.add, true, data.assets));
        const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
        const chosenOf = (t) => ((next.data.removed_tables || []).some((r) => same(r, t)) ? ''
          : next.data.tables[Object.keys(next.data.tables).find((k) => same(k, t))] || t);
        const lost = tablesOf(row).filter((t) => chosenOf(t) && missing.some((m) => same(m.table, chosenOf(t))));
        const stillLost = missing.filter((m) => lost.some((t) => same(chosenOf(t), m.table)))
          .map((m) => (same(chosenOf(primaryTableOf(row)), m.table) ? { ...m, primary: true } : m));
        setNotice([revertedSwapsText(reverted), lostTablesText(stillLost)].filter(Boolean).join(' '));
        setCollectedNote(collectedVibesText(collected));
        if (lost.length) {
          setChanging(Object.fromEntries(lost.map((t) => [t, true])));
          lost.forEach((t) => { loadSwaps(t); });
        }
      } catch (e) {
        if (!cancelled) setErrors([e.message]);
      } finally {
        clearTimeout(stall);
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; clearTimeout(stall); };
  }, [q, loadTry]); // eslint-disable-line react-hooks/exhaustive-deps

  const placeScope = useMemo(() => ({ business: context?.business_name || '', domain: domainOf(ucRow), useCaseAppName: caseAppNameOf(ucRow) }),
    [context?.business_name, ucRow]);
  const notebookEdit = editedNotebook(context?.latest);
  const editing = Boolean(context?.latest);
  const trainsModel = context?.trains_model !== false;
  const sourceTables = useMemo(() => {
    const removed = spec.data.removed_tables || [];
    return tablesOf(ucRow)
      .filter((t) => !removed.some((r) => r.toLowerCase() === t.toLowerCase()))
      .map((t) => spec.data.tables[t] || t);
  }, [ucRow, spec.data.tables, spec.data.removed_tables]);
  // The Discover row filters on the source tables (REQ-389): the chips, and whether Whole data is the choice now.
  const carriedRowFilters = sourceTables.reduce((n, table) => n + normalizeTableScope(scopeEntryOf(carriedScope, table) || {}).rows.length, 0);
  const wholeChosen = carriedRowFilters > 0 && sourceTables.every((table) => normalizeTableScope(scopeEntryOf(dataScope, table) || {}).rows.length === 0);
  const scopeChosen = spec.data?.table_scope !== undefined;

  const loadColumns = useCallback(async (table) => {
    if (!table || columnsByTable[table]) return;
    try {
      const data = await apiFetch(`/api/inspire/implement/columns?${q}&table=${encodeURIComponent(table)}`);
      setColumnsByTable((prev) => ({ ...prev, [table]: data.columns || [] }));
      setTagNotes((prev) => ({ ...prev, [table]: data.tags_read === false ? data.tags_note || '' : '' }));
      setColumnsErrors((prev) => ({ ...prev, [table]: '' }));
    } catch (e) {
      setColumnsErrors((prev) => ({ ...prev, [table]: e.message }));
    }
  }, [apiFetch, q, columnsByTable]);

  useEffect(() => {
    if (!context) return;
    sourceTables.forEach((t) => { loadColumns(t); });
  }, [context, sourceTables.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (loading || !touched.current || !draftStamp.current) return;
    writeWizardDraft(draftKey, { stamp: draftStamp.current, spec, step, build, visited });
  }, [loading, draftKey, spec, step, build, visited]);

  // REQ-003 (REQ-1454): a note that arrives in the footer after the plan (Nothing to build, Before you start) makes the body shorter; the
  // body keeps its scroll offset, so the row a person scrolled to the bottom edge sat under the footer. A body that shrinks while it is
  // scrolled gives the lost height back to its scroll offset, so what was at the bottom edge stays there. A render checks it in the same
  // commit; the observer covers a footer that grows with no render (a late font, a wrapped line).
  const bodyHeight = useRef(0);
  const keepBottomEdge = useCallback(() => {
    const body = bodyRef.current;
    if (!body) return;
    const lost = bodyHeight.current - body.clientHeight;
    if (lost > 0 && body.scrollTop > 0) body.scrollTop += lost;
    bodyHeight.current = body.clientHeight;
  }, []);
  useLayoutEffect(keepBottomEdge);
  const watchBody = useCallback((body) => {
    bodyRef.current = body;
    if (!body || typeof ResizeObserver === 'undefined') return undefined;
    const watch = new ResizeObserver(keepBottomEdge);
    watch.observe(body);
    return () => { watch.disconnect(); bodyRef.current = null; };
  }, [keepBottomEdge, loading]);
  useEffect(() => {
    bodyRef.current?.scrollTo?.(0, 0);
    setVisited((prev) => (prev.includes(step) ? prev : [...prev, step]));
    if (step === SUMMARY_STEP.id) setBackToSummary(false);
  }, [step]);

  useEffect(() => {
    if (!firstRunUnrecorded || scopeProfile.state === 'loading') return;
    setSpec((prev) => withProfileDefaults(prev, scopeProfile.profile));
  }, [firstRunUnrecorded, scopeProfile.state, scopeProfile.profile]);

  const groups = context?.widget_groups || NO_WIDGET_GROUPS;
  const built = builtVersion(context?.history);
  const liveFor = liveVersionForVibes(context?.history);
  const kpiOptions = useMemo(() => kpiTargetOptions(ucRow, context?.history), [ucRow, context?.history]);
  const scopeShown = withGroupingDefault(scopeValues((name) => spec.config.widgets?.[name]), scopeProfile.profile, spec.config.widgets?.[GROUP_BY]);
  const trackedKpi = trackedKpiOf(context?.history);
  const chosenKpi = kpiTargetOf(spec);
  const sampleStake = trackedKpi && (!chosenKpi || kpiKey(chosenKpi) === kpiKey(trackedKpi.record.name)) ? trackedKpi.impact : null;
  // Inside Inspire joins and names no App, so it never waits for the App list (REQ-418 ruling 1).
  const placeSettled = !spec.outputs.app || insideInspire(spec) || (targets !== null && (placeSet === 'default' || placeSet === 'person'));
  const features = preflight?.features || context?.features || ALL_FEATURES;
  const [seenAppRefusal, setSeenAppRefusal] = useState(null);
  const appKey = appInputsKey(spec, grantRound);
  const liveAppRefusal = appAccessRefusalOf(outputCheck, preflight);
  const appAccessOk = [outputCheck?.app, preflight?.checks?.app_access, preflight?.new_app].some((c) => c?.ok === true);
  useEffect(() => { if (liveAppRefusal) setSeenAppRefusal({ key: appKey, refusal: liveAppRefusal }); else if (appAccessOk) setSeenAppRefusal(null); }, [liveAppRefusal, appAccessOk, appKey]);
  const keptAppRefusal = seenAppRefusal?.key === appKey ? seenAppRefusal.refusal : null;
  const capabilities = preflight?.capabilities;
  const blocks = useMemo(() => outputBlocks(features, outputCheck, context?.assets, preflight, keptAppRefusal, capabilities), [features, outputCheck, context?.assets, preflight, keptAppRefusal, capabilities]);
  // The verdict is dropped while a check runs (no stale reason shows), but an output it blocked stays locked until the new verdict lands.
  const [blockedAtVerdict, setBlockedAtVerdict] = useState({});
  useEffect(() => { if (!checksBusy) setBlockedAtVerdict(blocks); }, [checksBusy, blocks]);
  const appRefusal = liveAppRefusal || keptAppRefusal;
  const extras = { columnsByTable, widgets: context?.widgets || [], trainsModel, mergeTargets: targets, held: context?.assets || {}, appLook: look, built, placeSettled,
    lakebase, warehouses, kpiOptions, settings: settingsList, sourceTables, scopeSteps: stepScope, scopeProfile: scopeProfile.profile, outputBlocks: blocks, capabilities };
  const chartDates = appInputDates(columnsByTable, sourceTables);
  const ownErrors = stepErrors(stepId, spec, extras, mode);
  const resultAuto = advanced.results || Boolean(placeNote) || outputCheck?.write?.ok === false;
  const errorBlock = stepId !== 'data' ? null : dataFilterProblems(spec).length ? 'filters' : resultTableProblems(spec.config.result_table).length ? 'results' : null;
  const dataFolded = dataChoice ?? errorBlock ?? (resultAuto ? 'results' : null);
  const resultsShown = dataFolded === 'results';
  const sourcesShown = dataFolded === null || dataFolded === 'sources' || dataFolded === 'closed';
  const filtersShown = dataFolded === null || dataFolded === 'filters' || dataFolded === 'closed';
  // The Source tables and Table filters lines show whenever their block is folded, also when the Data panel itself is folded to its one line.
  const sourcesFold = !sourcesShown && <FoldLine label="Source tables" what="Source tables" summary={`${sourceTables.length} ${sourceTables.length === 1 ? 'table' : 'tables'}: ${sourceTables.join(', ')}`} onOpen={() => { openFoldSection('data'); setDataChoice('sources'); }} />;
  const filtersFold = !filtersShown && <FoldLine label="Table filters" what="Table filters" summary={`${(spec.data.filters || []).length} filter${(spec.data.filters || []).length === 1 ? '' : 's'} on ${sourceTables.length} ${sourceTables.length === 1 ? 'table' : 'tables'}`} onOpen={() => { openFoldSection('data'); setDataChoice('filters'); }} />;
  const reach = steps.map((s, i) => i <= stepIndex || steps.slice(0, i).every((p) => !stepErrors(p.id, spec, extras, mode).length));
  const done = steps.map((s, i) => i < stepIndex && !stepErrors(s.id, spec, extras, mode).length);
  const goTo = (id) => { setErrors([]); setStep(id); };

  const eventRef = spec.data.column_roles.event_date || '';
  const estimate = (windowDays, more = {}) => profileEstimate({
    evidence: context?.evidence,
    table: primaryChosen,
    dateColumn: eventRef && refTable(eventRef).toLowerCase() === primaryChosen.toLowerCase() ? refColumn(eventRef) : '',
    windowDays,
    dataWindow: spec.data.window,
    ...more,
  }).text;

  const setProfile = (section, value) => patch(`config.profiles.${section}`, value);

  const setWidget = (name, value) => setSpec((prev) => {
    const widgets = { ...prev.config.widgets };
    if (value === '') delete widgets[name];
    else widgets[name] = value;
    const config = { ...prev.config, widgets };
    if (name === 'ai_endpoint') config.ai_endpoint = value;
    return { ...prev, config };
  });

  const useCaseHere = stepAsks(stepId, 'use_case', spec, extras, mode);
  const useCaseBlank = !spec.use_case.goal || !spec.use_case.decision_owner;
  const [useCaseAsked, setUseCaseAsked] = useState(false);
  useEffect(() => { if (!loading && useCaseHere && useCaseBlank) setUseCaseAsked(true); }, [loading, useCaseHere, useCaseBlank]);
  const [focusWhere, setFocusWhere] = useState('');
  useEffect(() => {
    if (!focusWhere) return;
    bodyRef.current?.querySelector(focusWhere)?.focus();
    setFocusWhere('');
  }, [focusWhere]);
  const fieldPlaces = [
    ['write the goal sentence', 'Goal sentence', '[data-use-case-field="goal"]', useCaseHere],
    ['name the decision owner', 'Decision owner', '[data-use-case-field="owner"]', useCaseHere],
    ...resultTableProblems('').map((e) => [e, 'Result table', '[data-choice="result-table"] input[name="result-place"]', shows('results')]),
  ].filter(([, , , here]) => here);
  const goToField = (where) => {
    if (where.includes('use-case-field')) setUseCaseAsked(true);
    else openFoldSection('results');
    setFocusWhere(where);
  };
  // Opens the Advanced line that holds a problem, so the person sees the field to fix; the goal and decision owner sit in the step itself.
  const revealProblems = (id) => {
    const hidden = advancedWithErrors(id, spec, extras, mode);
    if (hidden.length) setAdvanced((prev) => ({ ...prev, ...Object.fromEntries(hidden.map((section) => [section, true])) }));
  };
  const blockedBy = (id) => {
    setAttempted((prev) => ({ ...prev, [id]: true }));
    if (!stepErrors(id, spec, extras, mode).length) return false;
    revealProblems(id);
    if (id === SUMMARY_STEP.id) {
      const where = vibesProblem('mvp', spec.vibes, 'MVP') ? '[data-vibes="mvp"] textarea' : vibePreviousProblem(spec, built) ? '[data-vibe-previous] input' : '';
      if (where) bodyRef.current?.querySelector(where)?.focus();
    }
    return true;
  };

  const outputCheckPath = () => `/api/inspire/implement/output-check?${q}&${new URLSearchParams({
    table: spec.config.result_table, model_name: modelNameOf(spec) }).toString()}`;

  const grantNewApps = async () => {
    setGranting(true);
    try {
      const got = await apiPostJson(`/api/inspire/implement/grant-access?${q}&${new URLSearchParams({ kind: 'new_apps', table: spec.config.result_table }).toString()}`, {});
      setOutputCheck(await apiFetch(outputCheckPath()));
      setGrantRound((n) => n + 1);
      setNewAppsGrant({ text: got.detail, ran: got.ran || [] });
    } catch (e) {
      setNewAppsGrant({ text: e.message, ran: [] });
    } finally {
      setGranting(false);
    }
  };

  const countScope = async (scope) => {
    const counted = await apiPostJson(`/api/inspire/implement/readiness?${q}`, {
      table: scope.table,
      discovery_type: discoveryType,
      technique: fieldOf(ucRow, 'Analytics Technique', 'analytics_technique'),
      columns: scope.columns,
      filters: scope.filters,
      window: scope.window,
      history: historyNeedOf(spec),
    }, { raise: false }).catch(() => uncountedReadiness(scope)); // REQ-037: a refused count (source unreadable to the App) never stops Next; the last step shows the access refusal
    setCheckNotes((prev) => ({ ...prev, data: counted.unchecked || '' }));
    const groupColumns = scopeNarrowing(scope).length ? groupPartColumns(scopeProfile.profile) : [];
    // REQ-345: the empty-scope probe and the group counts read the table with no dependency on each other, so they run together.
    const [warning, groups] = await Promise.all([
      !counted.skipped && Number(counted.row_count) === 0
        ? emptyScopeWarningOf(scope, sourceTables, (table) => apiPostJson(`/api/inspire/implement/readiness?${q}`, {
          table, discovery_type: discoveryType, columns: [], filters: [], window: {},
        }, { raise: false }))
        : '',
      groupColumns.length && !counted.skipped
        ? apiPostJson(`/api/inspire/implement/group-counts?${q}`, { table: scope.table, columns: groupColumns, filters: scope.filters, window: scope.window })
          .then(scopedGroupRows).catch(() => null)
        : null,
    ]);
    return { ...counted, scope, warning, groups };
  };

  useEffect(() => {
    if (mode !== 'mvp' || !(narrowed || scopeNow.window?.column) || scopeCounted || !shows('first_run') || !scopeNow.table) return undefined;
    let live = true;
    countScope(scopeNow).then((got) => { if (live) setReadiness(got); }).catch(() => {});
    return () => { live = false; };
  }, [scopeKey, stepId]); // eslint-disable-line react-hooks/exhaustive-deps

  const countDataScope = async () => {
    const scope = readinessScope(spec, ucRow, dataScope, forecastDateFallback);
    if (scope.table) {
      // busy-ok: the Next button draws a spinning icon beside the checking text
      setChecking('Checking the data');
      setDataCheckAt(Date.now());
      try { setReadiness(await countScope(scope)); } finally { setDataCheckAt(0); }
    }
  };

  // REQ-457a: the choice is written when the first step is left and on every switch.
  const chooseBuild = (value) => {
    setBuild(value);
    remembered.current.choice = value;
    writeBuildChoice(remembered.current.ctx, value);
  };
  const standard = build === BUILD_STANDARD;

  const goNext = async () => {
    setErrors([]);
    if (stepId === 'how') writeBuildChoice(remembered.current.ctx, build);
    if (stepId === 'how') remembered.current.choice = build;
    const folds = steps[stepIndex].panels;
    // Back to Summary leaves the step at once: the folds it still has are reached from Summary's Change links.
    // Standard Look leaves in one Next (REQ-457a: What, Look, Build is three Nexts); blockedBy below still checks every Look section.
    if (folds.length > 1 && !backToSummary && !(standard && stepId === 'where') && foldActive !== folds[folds.length - 1]) {
      const sectionProblems = (PANEL_SECTIONS[foldActive] || []).flatMap((section) => sectionErrors(section, spec, extras));
      // The footer lists the step's problems live once the step is attempted, so a fixed field clears its line.
      if (sectionProblems.length) { revealProblems(stepId); setAttempted((prev) => ({ ...prev, [stepId]: true })); return; }
      // The data fold counts its scope before it folds, so the readiness note and too-few-rows warning show on the step's first Next.
      if (stepId === 'data' && foldActive === 'data') {
        try { await countDataScope(); } catch (e) { setErrors([e.message]); return; } finally { setChecking(''); }
      }
      openFoldSection(folds[folds.indexOf(foldActive) + 1]);
      return;
    }
    if (mode === 'notebook') {
      setStep(steps[stepIndex + 1].id);
      return;
    }
    if (blockedBy(stepId)) {
      if (stepId === 'data') setDataChoice(null);
      return;
    }
    try {
      // The data fold counted the scope when it folded; the results fold cannot change it, so leaving from there counts nothing.
      // Standard has no Data step: leaving What does what leaving Data does in Advanced, so both choices build the same spec.
      const leavesData = (stepId === 'data' && foldActive !== 'results') || (standard && stepId === 'delivery');
      if (leavesData) await countDataScope();
      const resultsLeaving = resultsOn || (standard && stepId === 'delivery');
      if (resultsLeaving && resultPlace === 'own') {
        const own = resultTableParts(ownTable);
        setSchemaJob({ state: 'running', text: `Creating the use case schema ${own.catalog}.${own.schema} in the background. You can keep going; Build waits for it.` });
        apiPostJson(`/api/inspire/implement/create-schema?${q}`, {
          catalog: own.catalog, schema: own.schema, tags: schemaTagsOf({ sessionId, useCaseId: spec.use_case_id, businessName: context?.business_name, inspireDatabase }),
        }).then(async (made) => {
          setOwnSchema((prev) => ({ ...(prev || {}), own_table: ownTable, table: ownTable, place: 'own', create: false }));
          setPlaceNote((made.warnings || []).join(' '));
          const check = await apiFetch(outputCheckPath(), { raise: false }).catch((e) => (checkCallRefused(e) ? { ok: false, detail: e.message } : { ok: true, unchecked: outputUncheckedText(spec.config.result_table, e) }));
          setOutputCheck(check.unchecked ? null : check);
          const failed = [check.write, check.safety, check.model].find((c) => c && !c.ok);
          setSchemaJob(failed ? { state: 'failed', text: failed.detail } : { state: 'done', text: '' });
        }).catch((e) => {
          setSpec((prev) => withResultTable(prev, resultTableParts(inspireTable)));
          setOwnSchema((prev) => ({ ...(prev || {}), place: 'inspire', create: false }));
          // REQ-131, REQ-260: the refused CREATE SCHEMA grant opens in Permission Required; the note names it in plain words
          raisePermissions([ownSchemaGrantPermission(own.catalog, context?.me?.username)]);
          setPlaceNote(`${ownSchemaFallbackNote(own.catalog)} ${failureReasonOf(e)}`);
          setOutputCheck(null);
          setSchemaJob({ state: 'failed', fellBack: true, text: `${ownSchemaFallbackNote(own.catalog)} ${failureReasonOf(e)}` });
        });
      } else if (resultsLeaving) {
        // busy-ok: the Next button draws a spinning icon beside the checking text
        setChecking('Checking you can write the result table');
        writeCheckRun.current = true;
        const check = await apiFetch(outputCheckPath(), { raise: false }).catch((e) => {
          if (checkCallRefused(e)) throw e;
          return { ok: true, unchecked: outputUncheckedText(spec.config.result_table, e) };
        });
        setOutputCheck(check.unchecked ? null : check);
        setCheckNotes((prev) => ({ ...prev, results: check.unchecked || '' }));
        if (!check.ok) {
          const failed = [check.write, check.safety, check.model].find((c) => c && !c.ok);
          setErrors([failed?.detail].filter(Boolean));
          return;
        }
      }
      let list = steps;
      let profile = scopeProfile.profile;
      if ((stepId === 'data' || (standard && stepId === 'delivery')) && scopeProfile.state === 'loading') {
        setChecking(PROFILE_WAITING);
        const done = await scopeProfile.wait();
        const doneSteps = scopeStepsOf(done.state, done.profile, ranBefore);
        list = wizardSteps(mode, spec, { ...doneSteps, settings: settingsFor(doneSteps, done.state === 'ready').length > 0, policied, editing: Boolean(context?.latest), build });
        profile = done.profile;
      }
      const next = list[stepIndexOf(list, nextStepAfter(list, stepId, { backToSummary, visited }))];
      if (next.id === 'first_run' || (standard && stepId === 'delivery')) setSpec((prev) => sameCheck(prev, withProfileDefaults(prev, profile)));
      setStep(next.id);
    } catch (e) {
      setErrors([e.message]);
    } finally {
      setChecking('');
    }
  };

  const edited = useMemo(() => editedWidgets(context?.latest), [context?.latest]);
  const wholeGroups = scopeSteps.firstRun ? recordGroupsValue(scopedFirstRun?.state === 'ready' ? scopedFirstRun.profile : scopedProfile, scopeShown) : '';
  const sentBase = useMemo(() => sentSpec(spec, lakebase, built, targets, placeScope, edited, wholeGroups), [spec, lakebase, built, targets, placeScope, edited, wholeGroups]);
  const sent = useMemo(() => withFixedApp(sentBase, blocks), [sentBase, blocks]);
  const runs = withFirstRunSaved(spec).config.widgets;
  const sentScope = withGroupingDefault(scopeValues((name) => runs?.[name]), scopeProfile.profile, runs?.[GROUP_BY]);
  const specKey = JSON.stringify(sentBase); // RC6-W0-02: not `sent`: the verdict's own blocks would re-key the check that produced them
  const ownErrorsKey = ownErrors.join('|');
  const buildStep = mode === 'mvp';
  const assetsChosen = stepId !== 'how';
  const appBlocked = Boolean(appUnreadable);
  const planReady = steps.filter((s) => BUILD_STEP_IDS.includes(s.id)).every((s) => !stepErrors(s.id, spec, { ...extras, outputBlocks: {}, capabilities: [] }, mode).length); // RC6-W0-02: without the verdict, which this check produces
  const defaultsLoading = !context || scopeProfile.state === 'loading'; // no choice made yet: nothing to check
  const preflightReq = useRef({ key: '', epoch: '', promise: null });
  const entries = useRef({ step: null, n: 0 });
  if (entries.current.step !== stepId) entries.current = { step: stepId, n: entries.current.n + (stepId === SUMMARY_STEP.id ? 1 : 0) };
  const epoch = `${grantRound}|${entries.current.n}`;
  useEffect(() => {
    if (!buildStep || defaultsLoading || resultTableProblems(spec.config.result_table).length) return undefined;
    let cancelled = false;
    setChecksBusy(true);
    const checks = preflightParams(spec);
    if (assetsChosen) checks.set('capabilities', '1');
    const url = `/api/inspire/implement/preflight?${q}&${checks.toString()}`;
    const key = `${url}|${specKey}`;
    const was = preflightReq.current;
    if (was.epoch === epoch && was.promise && was.key !== key && sameCheckSpecs.current.has(spec)) preflightReq.current = { ...was, key };
    else if (was.epoch !== epoch || was.key !== key) {
      const asked = was.epoch && was.epoch.split('|')[0] !== String(grantRound);
      preflightReq.current = { key, epoch, promise: asked ? apiPostJson(url, { spec: sent }, { raise: false }) : null };
      setPreflight(null);
      setPreflightError('');
    }
    const timer = setTimeout(async () => {
      const planNow = lastStep && !ownErrorsKey && planReady && !appBlocked;
      if (!preflightReq.current.promise) preflightReq.current = { key, epoch, promise: apiPostJson(url, { spec: sent }, { raise: false }) };
      const [pre, planned] = await Promise.allSettled([
        preflightReq.current.promise,
        planNow
          ? apiPostJson('/api/inspire/implement/plan', { inspire_database: inspireDatabase, warehouse_id: warehouseId, session_id: String(sessionId), spec: sent }, { raise: false })
          : Promise.resolve(null),
      ]);
      if (cancelled) return;
      setPreflight(pre.status === 'fulfilled' ? pre.value : null);
      setPreflightError(pre.status === 'fulfilled' ? '' : (pre.reason?.message || 'Could not check access'));
      if (pre.status === 'fulfilled' && pre.value?.checks?.app_name?.ok === false) {
        setAppNameRefusal({ name: spec.outputs.app_name, check: pre.value.checks.app_name });
      }
      if (pre.status === 'fulfilled') setAppUnreadable(pre.value.app_unreadable || null);
      setPlan(planned.status === 'fulfilled' ? planned.value : null);
      setPlanError(planned.status === 'fulfilled' ? '' : planned.reason.message);
      if (planned.status === 'rejected' && planned.reason.body?.app_unreadable) setAppUnreadable(planned.reason.body.app_unreadable);
      if (planned.status === 'fulfilled' && sharedSource(planned.value?.shared, null)) setPlanShared(planned.value.shared);
      setChecksBusy(false);
    }, 400);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [buildStep, specKey, ownErrorsKey, planReady, q, epoch, appBlocked, lastStep, assetsChosen, defaultsLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  const nameApp = (value) => {
    appNameTyped.current = true;
    setAppRenamed(null);
    setPlaceSet('person');
    patch('outputs.app_name', value);
  };
  const appNameCheck = spec.outputs.app && !spec.outputs.merge?.app ? preflight?.checks?.app_name || null : null;
  const appNameShown = appNameCheck || (appNameRefusal?.name === spec.outputs.app_name ? appNameRefusal.check : null);
  useEffect(() => {
    const check = appNameCheck;
    if (!check || check.ok !== false || !check.suggested || appNameTyped.current || check.name !== spec.outputs.app_name) return;
    setAppRenamed({ to: check.suggested, text: appRenamedText(check.name, check.suggested) });
    patch('outputs.app_name', check.suggested);
  }, [appNameCheck, spec.outputs.app_name]);
  useEffect(() => {
    if (lastStep && appNameCheck?.ok === false && (!appNameCheck.suggested || appNameTyped.current)) setLastNameShown(true);
  }, [lastStep, appNameCheck]);

  const grantAppRead = async () => {
    if (!appUnreadable) return;
    setGranting(true);
    try {
      // The spec the wizard is building goes with the tables, so the server checks them against that spec (before any build exists).
      const got = await apiPostJson(`/api/inspire/implement/grant-access?${q}&kind=source_tables`, { tables: appUnreadable.tables, spec: sent });
      const data = await apiFetch(`/api/inspire/implement/context?${contextQ}`);
      setContext(data);
      setAppGrant({ ...got, text: appGrantText(got) });
      setAppUnreadable(got.app_unreadable || null);
      setPreflight(null);
      setPreflightError('');
      setGrantRound((n) => n + 1);
    } catch (e) {
      setAppGrant({ ran: [], failed: [], error: e.message });
      if (e.body?.app_unreadable) setAppUnreadable(e.body.app_unreadable);
    } finally {
      setGranting(false);
    }
  };

  const held = useMemo(() => heldAssets(context?.assets, context?.gone_assets), [context]);
  const [ownLive, setOwnLive] = useState(null);
  useEffect(() => {
    if (live || !spec.use_case_id) return undefined;
    let on = true;
    apiFetch(`/api/inspire/implement/live?${q}`).then((data) => { if (on) setOwnLive(data); }).catch(() => {});
    return () => { on = false; };
  }, [live, q, apiFetch]); // eslint-disable-line react-hooks/exhaustive-deps
  const liveCheck = live || ownLive;
  const shared = sharedSource(planShared, liveCheck);
  const savedOutputs = context?.latest?.spec_json?.outputs || {};
  const moveNote = insideMoveNote(spec, held.app || '', { shared, joinedBefore: savedOutputs.merge?.app || '', sessionId, useCaseId: spec.use_case_id });
  useEffect(() => {
    if (!targets || !context || !spec.outputs.app || placeSet === 'default' || placeSet === 'person') return;
    if (placeSet === 'waiting') {
      setSpec((prev) => (joinsApp(prev) || insideInspire(prev) ? prev : withNewApp(prev, prev.outputs.app_placement, targets, placeScope)));
      setPlaceSet('person');
      return;
    }
    const saved = context.latest?.spec_json?.outputs || {};
    const savedApp = Boolean(saved.app) && !(context.gone_assets || []).includes('app');
    setSpec((prev) => withPlacementDefault(prev, targets, { held, saved: saved.app_placement, savedApp, ...placeScope }));
    setPlaceSet('default');
  }, [targets, context, held, placeScope, spec.outputs.app, placeSet]);

  useEffect(() => {
    if (!buildStep || targets !== null) return undefined;
    let cancelled = false;
    apiFetch(`/api/inspire/implement/merge-targets?${q}`)
      .then((data) => { if (!cancelled) setTargets(data.targets || {}); })
      .catch((e) => {
        if (cancelled) return;
        setTargets({});
        setTargetsError(e.message);
      });
    return () => { cancelled = true; };
  }, [buildStep, targets, apiFetch, q]);

  useEffect(() => {
    if (!spec.outputs.app || look !== null || lookError) return undefined;
    let cancelled = false;
    apiFetch('/api/inspire/implement/app-look')
      .then((data) => { if (!cancelled) setLook(data); })
      .catch((e) => { if (!cancelled) setLookError(e.message); });
    return () => { cancelled = true; };
  }, [spec.outputs.app, look, lookError, apiFetch]);

  useEffect(() => {
    if (look) setSpec((prev) => withAppLookDefaults(prev, look));
  }, [look, spec.outputs.app, spec.outputs.app_look]);

  useEffect(() => {
    const dropped = withoutMissingRoles(spec, columnsByTable);
    if (!dropped.note) return;
    setSpec((prev) => withoutMissingRoles(prev, columnsByTable).spec);
    setNotice((prev) => [prev, dropped.note].filter(Boolean).join(' '));
  }, [columnsByTable, spec]);

  useEffect(() => {
    const wanted = stepId === 'data' || (spec.outputs.app && (stepId === 'delivery' || stepId === 'where'));
    if (!wanted || warehouses !== null || warehousesError) return undefined;
    let cancelled = false;
    apiFetch('/api/warehouses')
      .then((data) => { if (!cancelled) setWarehouses(data.warehouses || []); })
      .catch((e) => { if (!cancelled) setWarehousesError(e.message); });
    return () => { cancelled = true; };
  }, [spec.outputs.app, stepId, warehouses, warehousesError, apiFetch]);

  const sourceTablesParam = sourceTables.join(',');
  useEffect(() => {
    if (!spec.outputs.app || lakebase !== null) return undefined;
    let cancelled = false;
    apiFetch(`/api/inspire/implement/lakebase?catalog_check=1&tables=${encodeURIComponent(sourceTablesParam)}`)
      .then((data) => { if (!cancelled) setLakebase(data); })
      .catch((e) => { if (!cancelled) setLakebase({ state: 'unknown', detail: e.message }); });
    return () => { cancelled = true; };
  }, [spec.outputs.app, lakebase, apiFetch, sourceTablesParam]);

  const resultParts = resultTableParts(spec.config.result_table);
  const ownTable = ownSchema?.own_table ?? nameOrEmpty(() => defaultResultTable(inspireDatabase, spec.use_case_id, sessionId, context?.business_name));
  const inspireTable = inspireSchemaResultTable(inspireDatabase, spec.use_case_id, sessionId);
  const resultPlace = resultPlaceOf(spec.config.result_table, ownTable, inspireTable);
  const placeBlocks = resultPlaceBlocks(ownSchema, ownTable, inspireTable, ownSchema?.catalog || resultTableParts(ownTable).catalog);
  // Next runs the write check (goNext). From then on it re-runs whenever its inputs change while the results fold is shown: the table, the model name,
  // or coming back to the fold after Back, so the result on screen is never a check of other inputs. A new check clears the old result at once.
  // An own-schema table is checked after its schema is created (goNext).
  const writeCheckKey = resultsOn && isOpenSection('results') && resultPlace !== 'own' ? outputCheckPath() : '';
  useEffect(() => {
    if (!writeCheckKey || !writeCheckRun.current) return undefined;
    let live = true;
    setOutputCheck(null);
    const timer = setTimeout(() => {
      apiFetch(writeCheckKey, { raise: false })
        .then((check) => { if (live) setOutputCheck(check.unchecked ? null : check); })
        .catch((e) => { if (live) setOutputCheck(checkCallRefused(e) ? { ok: false, detail: e.message } : null); });
    }, 400);
    return () => { live = false; clearTimeout(timer); };
  }, [writeCheckKey]); // eslint-disable-line react-hooks/exhaustive-deps -- keyed by the check's inputs
  useEffect(() => {
    if (!resultsOn || catalogs !== null) return undefined;
    let cancelled = false;
    apiFetch(`/api/catalogs?warehouse_id=${encodeURIComponent(warehouseId || '')}`)
      .then((data) => {
        if (cancelled) return;
        setCatalogs((data.catalogs || []).map((c) => c.name).filter(Boolean));
        setCatalogsCut(Boolean(data.truncated));
      })
      .catch((e) => {
        if (cancelled) return;
        setCatalogs([]);
        setCatalogsError(e.message);
      });
    return () => { cancelled = true; };
  }, [stepId, resultsOn, catalogs, apiFetch, warehouseId]);

  useEffect(() => {
    const catalog = resultParts.catalog;
    if (!resultsOn || !catalog || schemas[catalog] || catalogsError) return undefined;
    let cancelled = false;
    apiFetch(`/api/catalogs/${encodeURIComponent(catalog)}/schemas?warehouse_id=${encodeURIComponent(warehouseId || '')}`)
      .then((data) => {
        if (cancelled) return;
        const names = (data.schemas || []).map((s) => s.name).filter(Boolean);
        setSchemas((prev) => ({ ...prev, [catalog]: { names } }));
      })
      .catch((e) => { if (!cancelled) setSchemas((prev) => ({ ...prev, [catalog]: { names: [], error: e.message } })); });
    return () => { cancelled = true; };
  }, [stepId, resultParts.catalog, schemas, catalogsError, apiFetch, warehouseId]);

  const createPlace = async (kind, name) => {
    const catalog = kind === 'catalog' ? name : resultParts.catalog;
    await apiPostJson(`/api/inspire/implement/create-schema?${q}`, kind === 'catalog' ? { catalog } : { catalog, schema: name });
    if (kind === 'catalog') setCatalogs((prev) => [...new Set([...(prev || []), name])].sort((a, b) => a.localeCompare(b)));
    else setSchemas((prev) => (prev[catalog] ? { ...prev, [catalog]: { ...prev[catalog], names: [...new Set([...(prev[catalog].names || []), name])] } } : prev));
    setSpec((prev) => withResultTable(prev, { ...resultTableParts(prev.config.result_table), catalog, schema: kind === 'catalog' ? '' : name }));
    setOutputCheck(null);
  };

  const cancel = () => {
    clearWizardDraft(draftKey);
    onClose();
  };

  const markTouched = (e) => {
    if (e.target?.closest?.('input, select, textarea, [role="checkbox"], [role="radio"], [data-option],[data-draft-change]')) touched.current = true;
  };

  const startOver = () => {
    clearWizardDraft(draftKey);
    touched.current = false;
    groupingDefaulted.current = false;
    accessDefaulted.current = false;
    setDraftBack(false);
    setPlaceSet('');
    setVisited([]);
    if (loadedSpec.current) setSpec(loadedSpec.current);
    setStep(focus?.step ? initialStepId(focus, 'mvp', loadedSpec.current, stepScope) : remembered.current.choice ? 'delivery' : 'how');
  };

  const submit = async () => {
    setErrors([]);
    setWaitingTables([]);
    if (blockedBy(stepId) || submitted.current || storagePending || moneySeeding) return;
    submitted.current = true;
    setBusy(true);
    beginStartingBuild(sent.use_case_id);
    const queued = untilQueued(sent.use_case_id, () => apiFetch(`/api/inspire/implement/history?${q}`));
    try {
      const data = await trackBuildSubmit(sent, () => Promise.race([queued.found, withStartDeadline((signal) => apiPostJson('/api/inspire/implement/submit', {
        inspire_database: inspireDatabase,
        warehouse_id: warehouseId,
        session_id: String(sessionId),
        notebook_path: settings.notebookPath,
        spec: sent,
        rebuild_as_is: rebuildAsIs,
      }, { signal }), { label: 'The build' })]));
      if (data?.waiting_for_access) {
        submitted.current = false;
        endStartingBuild();
        setWaitingTables(Array.isArray(data.tables) ? data.tables : []);
        return;
      }
      clearWizardDraft(draftKey);
      onImplemented(data);
    } catch (e) {
      submitted.current = false;
      endStartingBuild();
      setErrors([e.message]);
    } finally {
      queued.stop();
      setBusy(false);
    }
  };

  const generateNotebook = async () => {
    setErrors([]);
    setBusy(true);
    try {
      const data = await withStartDeadline((signal) => apiPostJson('/api/inspire/generate-genie', genieNotebookRequest({
        inspireDatabase, warehouseId, sessionId, useCaseId: spec.use_case_id, notebookPath: settings.notebookPath,
      }), { signal }), { label: 'The notebook build' });
      clearWizardDraft(draftKey);
      onImplemented({ mode: 'notebook', use_case_id: spec.use_case_id, run_id: data.run_id, job_run_url: data.job_run_url });
    } catch (e) {
      setErrors([e.message]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (stepId !== 'data' || !advanced.data) return undefined;
    let cancelled = false;
    apiFetch(`/api/inspire/implement/serving-endpoints?${q}`)
      .then((data) => { if (!cancelled) setEndpoints(data.endpoints || []); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [stepId, advanced.data, apiFetch, q]);

  useEffect(() => {
    if (stepId !== 'delivery' || !spec.outputs.alert || destinations !== null) return undefined;
    let cancelled = false;
    apiFetch('/api/inspire/implement/destinations')
      .then((data) => { if (!cancelled) setDestinations(data.destinations || []); })
      .catch((e) => {
        if (cancelled) return;
        setDestinations([]);
        setDestinationsError(e.message);
      });
    return () => { cancelled = true; };
  }, [stepId, spec.outputs.alert, destinations, apiFetch]);

  useEffect(() => {
    if (principalQ.length < 2) {
      setPrincipals([]);
      return undefined;
    }
    const t = setTimeout(() => {
      apiFetch(principalSearchUrl(q, principalQ, principalKind))
        .then((data) => setPrincipals(data.principals || []))
        .catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [principalQ, principalKind, apiFetch, q]);

  const title = nameOfUseCase(ucRow) || spec.use_case_name || displayId(spec.use_case_id);
  const genieOff = genieCodeOff(features);
  const unavailable = Object.keys(blocks);
  const unavailableKey = unavailable.join(',');

  useEffect(() => {
    if (loading || !unavailableKey || stepId !== 'delivery') return;
    const off = unavailableKey.split(',');
    setSpec((prev) => {
      const next = withoutUnavailableOutputs(prev, off, context?.assets);
      const top = bestOutput(blocks);
      const kept = top && !IMPLEMENT_OUTPUTS.some((o) => next.outputs[o.id]) ? withOutput(next, top.id, true, context?.assets) : next;
      const lost = droppedOutputs(prev, kept, blocks);
      if (lost.length) setDropped((was) => [...was.filter((d) => !lost.some((l) => l.id === d.id)), ...lost]);
      return sameCheck(prev, kept);
    });
  }, [loading, unavailableKey, context?.assets, stepId]); // eslint-disable-line react-hooks/exhaustive-deps

  const personal = sourceTables.flatMap((t) => columnsByTable[t] || []).find((c) => personalColumn(c?.name, c?.tags))?.name || '';
  useEffect(() => {
    if (loading || !personal || context?.latest || accessDefaulted.current) return;
    accessDefaulted.current = true;
    setSpec((prev) => (prev.outputs.app_access === 'user' ? prev : withAppAccess(prev, 'user')));
  }, [loading, personal, context?.latest]);

  if (loadStalled) {
    return (
      <Overlay title={title} uc={uc} steps={steps} stepsReady={false} step={stepIndex} onClose={cancel}>
        <div data-wizard-load-error="" role="alert" className="min-h-[356px] space-y-3 p-8 text-sm text-text-secondary">
          <p>The use case did not load in time. Check your connection, then try again.</p>
          <p>go/inspire keeps waiting: the wizard opens by itself if the use case arrives.</p>
          <button data-variant="secondary" type="button" className="font-semibold underline" onClick={() => { setLoadStalled(false); setLoading(true); setLoadTry((n) => n + 1); }}>Try again</button>
        </div>
      </Overlay>
    );
  }

  if (loading) {
    return (
      <Overlay title={title} uc={uc} steps={steps} stepsReady={false} step={stepIndex} onClose={cancel}>
        <div data-wizard-loading="" className="min-h-[356px] space-y-3 p-8 text-sm text-text-secondary">
          <p className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Loading the use case…</p>
          {[3 / 4, 1 / 2, 2 / 3].map((w) => <span key={w} aria-hidden="true" className="block h-10 animate-pulse rounded-md bg-bg-subtle" style={{ width: `${w * 100}%` }} />)}
        </div>
      </Overlay>
    );
  }

  const dataSummary = [
    spec.data.window?.start || spec.data.window?.end ? `Window ${spec.data.window.start || 'open'} to ${spec.data.window.end || 'open'}` : 'No date window',
    spec.data.column_roles && Object.values(spec.data.column_roles).some(Boolean) ? 'Column roles set by you' : "Column roles chosen by go/inspire",
    spec.config.warehouse_id ? warehouseLabel(warehouses, spec.config.warehouse_id) : 'No SQL warehouse picked',
  ].join(' · ');
  const chosenDestinations = spec.outputs.alert_destinations || [];
  const checkEntries = checksFor(preflight?.checks, spec.outputs);
  const generalChecks = checkEntries.filter(([k]) => !TILE_CHECK_KEYS.includes(k));
  const freshness = freshnessOf(spec.schedule);
  const checkStepOf = (k) => {
    if (PLACE_CHECKS.includes(k)) return 'where';
    if (ACCESS_CHECKS.includes(k)) return 'where';
    return CHOOSE_CHECKS.includes(k) || TILE_CHECK_KEYS.includes(k) ? 'delivery' : SUMMARY_STEP.id;
  };
  const checkStepLabel = (k) => steps.find((s) => s.id === checkStepOf(k))?.label || SUMMARY_STEP.label;
  const deliveryChecks = buildStep
    ? checkEntries.filter(([k, v]) => !v.ok && checkStepOf(k) !== stepId && (lastStep || steps.findIndex((s) => s.id === checkStepOf(k)) < stepIndex))
      .map(([k, v]) => `${PREFLIGHT_LABELS[k] || k.replace(/_/g, ' ')}: ${v.detail} (fix it on ${checkStepLabel(k)})`)
    : [];
  const earlierGaps = buildStep && lastStep
    ? steps.filter((s) => BUILD_STEP_IDS.includes(s.id) && s.id !== stepId)
      .flatMap((s) => stepErrors(s.id, spec, extras, mode).filter((e) => e !== APP_PLACE_WAITING).map((e) => `${e} (fix it on ${s.label})`))
    : [];
  const footerErrors = [...new Set([
    ...(attempted[stepId] ? ownErrors : []),
    ...errors,
    ...(stepId === 'data' ? Object.values(columnsErrors).filter((e) => e && !['metric_view', 'unknown_type'].includes(permanentPickProblem(e))) : []),
    ...(buildStep ? [lastStep ? planError : '', lastStep ? '' : preflightError, ...deliveryChecks, ...earlierGaps] : []),
  ].filter(Boolean))];
  const checkAgain = async () => {
    setPreflight(null);
    setPreflightError('');
    setGrantRound((n) => n + 1);
    try {
      const data = await apiFetch(`/api/inspire/implement/context?${contextQ}`);
      setContext(data);
      setAppUnreadable(data.app_unreadable || null);
    } catch (e) {
      setErrors([e.message]);
    }
  };
  // A picked table that is gone, a metric view, or a table whose type cannot be read stays wrong until the person changes the pick: no Try again.
  const footerRetry = new Map([
    ...Object.entries(columnsErrors).filter(([, e]) => e && !permanentPickProblem(e)).map(([table, e]) => [e, () => loadColumns(table)]),
    // A refusal of the pick (metric view, unknown type, gone table) stays wrong until the pick changes: no Try again. A busy check does.
    ...(planError && !permanentPickProblem(planError) ? [[planError, checkAgain]] : []),
    [preflightError, checkAgain],
  ].filter(([e]) => e));
  const accessVerdict = accessVerdictOf({ preflight, error: preflightError, busy: checksBusy, unread: appUnreadable });
  const unchanged = lastStep && accessVerdict === 'ok' && Boolean(plan?.unchanged);
  const sourceRefused = accessVerdict === 'refused';
  // REQ-042: an App that cannot read a source is always an access refusal, even when the preflight also lists the table as missing for the App.
  const sourceAccessRefused = sourceRefused && (Boolean(appUnreadable) || !preflight?.checks?.sources?.missing);
  const storagePending = storageChecking(spec, lakebase);
  // A Build before the default money rule is seeded (saved answers and the table profile still loading) sent a spec with no money rule.
  const moneySeeding = mode === 'mvp' && !spec.money;
  const implementBlocked = moneySeeding || busy || checksBusy || storagePending || !placeSettled || dataMinimumBlocks(readCounted) || schemaJob?.state === 'running' || (schemaJob?.state === 'failed' && !schemaJob.fellBack) || rebuildNeedsChoice(plan, rebuildAsIs) || sourceRefused
    || (!ownErrors.length && (!preflight || !checkEntries.every(([, c]) => c.ok) || (lastStep && (!plan || Boolean(planError)))))
    || (lastStep && accessVerdict !== 'ok' && accessVerdict !== 'refused');
  const palette = (look?.palette_colors || []).find((p) => p.id === spec.outputs.app_look.palette) || null;
  const best = oneBestPerStep({
    build: bestBuild(),
    output: bestOutput(blocks),
    result: bestResultPlace(placeBlocks, ownSchema?.catalog || resultTableParts(ownTable).catalog),
    freshness: bestFreshness(spec),
    holdout: bestHoldout(),
    kpi: bestKpi(kpiOptions, trackedKpi),
    appTarget: bestAppTarget(spec, targets, placeScope),
    heldApp: bestHeldApp(held.app || ''),
    appPolicy: bestAppPolicy(spec, targets, placeScope),
    appAccess: bestAppAccess({ personal }),
    appOption: bestAppOption(),
    replaceEdits: bestReplaceEdits(),
    layout: bestLook('layout', spec),
  });
  const groupingNow = spec.config.widgets?.[GROUP_BY] || scopeShown[GROUP_BY];
  const groupingPicked = groupingOf(scopeProfile.profile, groupingNow);
  const freshLabel = FRESHNESS_OPTIONS.find((o) => o.id === freshness)?.label || 'Custom';
  const firstRunLine = scopeSteps.firstRun ? firstRunSummaryText(scopedFirstRun?.state === 'ready' ? scopedFirstRun.profile : scopedProfile, sentScope) : '';
  const summaryRows = pickedSummary(spec, sourceTables, {
    grouping: scopeSteps.grouping && groupingPicked ? `${groupingPicked.label} · ${groupingCountText(groupingCount(groupingPicked, scopedFirstRun?.profile || scopedProfile))}` : '',
    firstRun: firstRunLine,
    settings: settingsList.length ? counted(settingsList.length, 'setting') : '',
    dropped: dropped.filter((d) => !spec.outputs[d.id]),
    storage: appStorageText(spec, lakebase),
  });
  const hiddenRow = (row) => !steps.some((x) => x.id === row.step);
  // A row of a step Standard does not show: its blocking errors, named on the row, from the same step in Advanced.
  const hiddenErrors = (row) => (hiddenRow(row) ? stepErrors(row.step, spec, { ...extras, scopeSteps: { ...stepScope, build: BUILD_ADVANCED } }, mode) : []);
  const openMeasure = (part) => { setMoneyPart(Math.max(0, moneyParts.indexOf(part))); setMeasureOpen(part); setMeasureKey((n) => n + 1); };
  const changeStep = (id, part) => {
    setErrors([]);
    if (MEASURE_IMPACT_PARTS.includes(part)) { openMeasure(part); return; }
    setBackToSummary(true);
    setStep(id);
  };
  // "Change in Advanced": switch to Advanced, keep every choice, and open the step the row belongs to.
  const changeInAdvanced = (row) => { chooseBuild(BUILD_ADVANCED); changeStep(row.step, row.part); };
  const nextIsSummary = backToSummary && nextStepAfter(steps, stepId, { backToSummary, visited }) === SUMMARY_STEP.id;

  const pickTable = (original, value) => {
    const refused = duplicateSourceNotice(sourceTables, original, spec.data.tables[original] || original, value);
    if (refused) { setNotice(refused); return; }
    const picked = pickedTable(spec, original, value);
    setSpec(picked.spec);
    if (picked.notice !== null) setNotice(picked.notice);
    setChanging((prev) => ({ ...prev, [original]: false }));
  };

  const toggleOutput = (id, checked) => setSpec((prev) => withOutput(prev, id, checked, context?.assets));

  return (
    <Overlay title={title} uc={uc} steps={steps} stepsReady={!loading && scopeReady} step={stepIndex} part={foldPanels.length > 1 && !(standard && stepId === 'where') ? { at: foldPanels.indexOf(foldActive) + 1, of: foldPanels.length } : null} reach={reach} done={done} onGo={goTo} onDetails={() => setDetails(true)}
      onClose={cancel} onTouch={markTouched}>
      {details && <UseCaseDrawer title={title} ucRow={ucRow} spec={spec} patch={patch} onOwner={(owner) => setSpec((prev) => withDecisionOwner(prev, owner))} onClose={() => setDetails(false)} />}
      <div ref={watchBody} data-wizard-body="" className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-5">
        {draftBack && (
          <div role="note" aria-label="Your draft" data-wizard-draft="" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-info/20 bg-info-bg px-3 py-2 text-[12px] text-text-primary">
            <span>{DRAFT_BACK_NOTE}</span>
            <button data-variant="secondary" type="button" data-wizard-start-over="" onClick={startOver} className="text-[12px] font-medium text-db-red-fg underline-offset-2 hover:underline glow-focus">{DRAFT_START_OVER}</button>
          </div>
        )}
        {stepIndex === 0 && (
          <>
            {genieOff && (
              <div role="note" aria-label={GENIE_CODE_OFF_TITLE} className="rounded-lg border border-warning/30 bg-warning-bg px-3 py-2 text-[12px] space-y-1">
                <p className="font-semibold text-text-primary">{GENIE_CODE_OFF_TITLE}</p>
                <p className="text-text-primary">{genieOff.reason}</p>
                {genieOff.fix && <p className="text-text-primary">Admin fix: {genieOff.fix}</p>}
              </div>
            )}
          </>
        )}

        {stepId === 'data' && mode === 'notebook' && (
          <section className="space-y-3" aria-label="Tables the notebook uses">
            <h3 className="text-sm font-semibold text-text-primary">Tables the notebook uses</h3>
            <p className="text-[12px] text-text-secondary">
              go/inspire writes the notebook over the tables this use case was discovered with.
            </p>
            <ul className="space-y-1.5">
              {tablesOf(ucRow).map((t) => (
                <li key={t} className="flex items-center justify-between gap-3 border border-border rounded-md px-3 py-2 text-[12px]">
                  <span className="font-mono text-text-primary truncate">{t}</span>
                  {t === primaryOriginal && <span className="shrink-0 text-xs uppercase tracking-wide text-text-tertiary">primary</span>}
                </li>
              ))}
            </ul>
            {tablesOf(ucRow).length === 0 && (
              <p className="text-[12px] text-text-tertiary">This use case names no tables, so the notebook works from its description alone.</p>
            )}
          </section>
        )}

        {stepId === 'notebook' && (
          <section className="space-y-3 text-[12px] text-text-secondary" aria-label="Notebook">
            <h3 className="text-sm font-semibold text-text-primary">Write the Databricks AI notebook</h3>
            <p>
              go/inspire runs Implement Use Cases for this session with only {displayId(spec.use_case_id)} selected. It writes the Databricks AI instruction for this use case
              and saves it as the use case notebook{notebookFolder ? ` under ${notebookFolder}` : ''}. Nothing else is built, and no other use case changes.
            </p>
            {ucRow.notebook_path && (
              <p>
                The current notebook, <span className="font-mono text-text-primary">{ucRow.notebook_path}</span>, is replaced.
                If you edited it, go/inspire keeps it and writes the new notebook beside it.
              </p>
            )}
            {editing && <p>Your MVP (v{context.latest.spec_version}) is not changed.</p>}
            <p>The run takes a few minutes. Follow it on the Build page.</p>
          </section>
        )}

        {(stepId === (standard ? 'delivery' : 'data') ? (appUnreadable || appGrant) : (lastStep && appGrant)) && <AppReadAccess offer={appUnreadable} result={appGrant} busy={granting} onGrant={grantAppRead} />}

        {useCaseHere && useCaseAsked && (
          <section aria-label="Use case goal" data-use-case-inline="" className="space-y-3">
            <UseCaseFields spec={spec} patch={patch} onOwner={(owner) => setSpec((prev) => withDecisionOwner(prev, owner))} />
          </section>
        )}
        {!(stepId === 'data' && mode === 'mvp' && sourcesFold) && foldLine('data', 'Source table', primaryChosen || 'not picked yet')}
        {stepId === 'data' && mode === 'mvp' && !isOpenSection('data') && <>{sourcesFold}{filtersFold}</>}
        {stepId === 'data' && mode === 'mvp' && isOpenSection('data') && (
          <>
            {sourcesFold}
            {sourcesShown && <section className="space-y-2">
              <div>
                <h3 className="text-sm font-semibold text-text-primary">Source tables</h3>
                <p className="text-xs text-text-tertiary">go/inspire picked these for this use case. Genie builds on them unless you change one.</p>
              </div>
              {notice && <p className="text-xs text-text-secondary bg-bg border border-border rounded-md px-3 py-2">{notice}</p>}
              <SourceTables
                tables={tablesOf(ucRow)}
                spec={spec}
                primary={primaryOriginal}
                swaps={swaps}
                swapsWhy={swapsWhy}
                changing={changing}
                lostReason={lostReason}
                blockerOf={(original) => removalBlocker(ucRow, spec, original)}
                selectClass={inputCls}
                onToggle={(original) => {
                  const open = !changing[original];
                  setChanging((prev) => ({ ...prev, [original]: open }));
                  if (open && swaps[original] === undefined) loadSwaps(original);
                }}
                onPick={pickTable}
                onSearch={searchTable}
                onRestore={(original) => { setSpec((prev) => restoreTable(prev, original)); setNotice(''); }}
              />
            </section>}

            {filtersFold}
            {filtersShown && <SourceTableBlocks tables={sourceTables} spec={spec} setSpec={setSpec} />}

            <Advanced open={advanced.data} onToggle={() => toggleAdvanced('data')} what="data settings" summary={dataSummary}>
              <RowSubjectCheck
                check={grainCheck(spec, ucRow, columnsByTable, sourceTables)}
                options={entityKeyOptions(columnsByTable, sourceTables)}
                chosen={spec.data.column_roles.entity_id || ''}
                tagNotes={sourceTables.filter((t) => tagNotes[t]).map((t) => `${tagNotes[t]}: ${t}.`)}
                inputClass={inputBase}
                onPick={(ref) => setSpec((prev) => withEntityKey(prev, ref))}
              />
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs text-text-secondary">
                  Column roles: go/inspire&apos;s choice uses the columns the use case&apos;s Databricks AI instruction names. Pick a column
                  only to override it.
                </p>
                {Object.values(spec.data.column_roles).some(Boolean) && (
                  <button data-variant="secondary" type="button" data-draft-change="" className="text-xs text-db-red-fg shrink-0" onClick={() => patch('data.column_roles', {})}>
                    {RESET_ROLES_LABEL}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {COLUMN_ROLES.filter((role) => trainsModel || role !== 'label').map((role) => (
                  <Field key={role} label={role.replace('_', ' ')}>
                    <select
                      className={inputCls}
                      value={spec.data.column_roles[role] || ''}
                      onChange={(e) => patch('data.column_roles', { ...spec.data.column_roles, [role]: e.target.value })}
                    >
                      <option value="">go/inspire&apos;s choice</option>
                      {sourceTables.flatMap((table) => (columnsByTable[table] || []).map((c) => (
                        <option key={`${table}.${c.column_name}`} value={`${table}.${c.column_name}`}>
                          {table}.{c.column_name}
                        </option>
                      )))}
                    </select>
                  </Field>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Window start">
                  <input type="date" className={inputCls} value={spec.data.window.start} onChange={(e) => patch('data.window', { ...spec.data.window, start: e.target.value })} />
                </Field>
                <Field label="Window end">
                  <input type="date" className={inputCls} value={spec.data.window.end} onChange={(e) => patch('data.window', { ...spec.data.window, end: e.target.value })} />
                </Field>
              </div>
              <p className="text-xs text-text-tertiary">
                Next counts the rows to work with before Genie starts.
              </p>
              {mode === 'mvp' && <p data-settings-pointer="" className="text-xs text-text-secondary">{SETTINGS_ON_THEIR_STEP}</p>}
              {[['Business rules', groups.business], ['Model', groups.model], ['AI', groups.ai], ['Use-case extras', groups.extras]]
                .map(([label, list]) => [label, mode === 'mvp' ? (list || []).filter((w) => !isSettingWidget(w)) : list])
                .filter(([, list]) => mode !== 'mvp' || list.length > 0)
                .map(([label, list]) => (
                <div key={label} className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-text-tertiary">{label}</h4>
                  {(list || []).length === 0 && <p className="text-xs text-text-tertiary">None on this instruction yet. Genie will fill them on the first build.</p>}
                  {(list || []).map((w) => (
                    <WidgetInput
                      key={w.name}
                      widget={w}
                      value={spec.config.widgets[w.name] ?? (w.name === 'ai_endpoint' && spec.config.ai_endpoint ? spec.config.ai_endpoint : undefined)}
                      endpoints={endpoints}
                      onChange={(value) => setWidget(w.name, value)}
                    />
                  ))}
                  {mode !== 'mvp' && label === 'Use-case extras' && (groups.extras_kept_default || []).length > 0 && (
                    <p className="text-xs text-text-tertiary">{keptDefaultsText(groups.extras_kept_default)}</p>
                  )}
                </div>
              ))}
              <BuildWarehouseField value={spec.config.warehouse_id} warehouses={warehouses} warehousesError={warehousesError} onWarehousesRetry={onWarehousesRetry}
                onChange={(value) => patch('config.warehouse_id', value)} />
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-text-tertiary">Run profiles</h4>
                <div className="space-y-1">
                  <ProfileInput spec={spec} path="preview.entity_cap" onChange={setProfile} />
                  <p className="text-xs text-text-tertiary">Preview reads {estimate(spec.config.profiles.full_load.window_days, { entityCap: spec.config.profiles.preview.entity_cap })}.</p>
                </div>
                {trainsModel && (
                  <div className="space-y-1">
                    <div className="grid grid-cols-2 gap-2">
                      <ProfileInput spec={spec} path="training.window_days" onChange={setProfile} />
                      <ProfileInput spec={spec} path="training.sample_entities" onChange={setProfile} />
                    </div>
                    <p className="text-xs text-text-tertiary">Training reads {estimate(spec.config.profiles.training.window_days, { sampleEntities: spec.config.profiles.training.sample_entities })}.</p>
                  </div>
                )}
                <div className="space-y-1">
                  <ProfileInput spec={spec} path="full_load.window_days" onChange={setProfile} />
                  <p className="text-xs text-text-tertiary">Each full run reads {estimate(spec.config.profiles.full_load.window_days)}.</p>
                </div>
                {!trainsModel && <p className="text-xs text-text-tertiary">This use case does not train a model, so it has no training profile.</p>}
              </div>
            </Advanced>
          </>
        )}

        {foldLine('first_run', FIRST_RUN_LABEL, firstRunLine || (narrowed ? 'Only the rows you narrowed to' : 'All rows of the source table'))}
        {((shows('grouping') && mode === 'mvp' && (scopeSteps.grouping || scopeProfile.state === 'loading')) || shows('first_run')) && isOpenSection(shows('first_run') ? 'first_run' : 'grouping') && (
          <section aria-label={shows('first_run') ? FIRST_RUN_TITLE : GROUPING_TITLE} data-scope-step={shows('first_run') ? 'first_run' : 'grouping'} className="space-y-3">
            <h3 className="text-sm font-semibold text-text-primary">{shows('first_run') ? FIRST_RUN_TITLE : GROUPING_TITLE}</h3>
            {shows('grouping') && <p data-grouping-example-plain="" className="text-[12px] text-text-secondary">{GROUPING_EXAMPLE}{groupingChoices(scopeProfile.profile).length > 1 ? ` ${GROUPING_PICK}` : ''}</p>}
            {shows('first_run') && <GroupingChosen values={scopeShown} profile={scopedFirstRun?.profile || scopedProfile} />}
            <ScopeSettings part={shows('first_run') ? 'first_run' : 'grouping'} values={scopeShown} profile={scopedProfile} profileState={scopeProfile.state} profileError={scopeProfile.error}
              groups={scopedFirstRun} settings={scopeSettingList} onChange={(name, value) => setSpec((prev) => withSetting(prev, { name, source: 'widget' }, value))}
              unrecorded={firstRunUnrecorded}
              groupingChosenBy={groupingChosenBy(spec.config.widgets?.[GROUP_BY], scopeProfile.profile)} />
          </section>
        )}

        {foldLine('results', 'Result table', resultTableShortName(spec.config.result_table) || 'not set yet')}
        {resultsOn && isOpenSection('results') && (
          <Advanced open={resultsShown} onToggle={() => { if (resultsShown) { setAdvanced((prev) => ({ ...prev, results: false })); setDataChoice('closed'); } else setDataChoice('results'); }} what="result table" closeLabel="Hide"
            summary={`Result table: ${spec.config.result_table || 'not set yet'}`}>
            <ResultTableStep
              table={spec.config.result_table}
              ownTable={ownTable}
              inspireTable={inspireTable}
              place={resultPlace}
              note={placeNote}
              outputCheck={outputCheck}
              onChange={(parts) => {
                setSpec((prev) => withResultTable(prev, parts));
                setOutputCheck(null);
                // REQ-131, REQ-260: picking Its own schema raises its CREATE SCHEMA grant; the wizard does not raise it on load
                const picked = resultPlaceOf([parts.catalog, parts.schema, parts.table].filter(Boolean).join('.'), ownTable, inspireTable);
                const grant = ownSchemaPickPermission(picked, ownSchema);
                if (grant) raisePermissions([grant]);
              }}
              best={best.result}
              blocks={placeBlocks}
            >
              <ResultPlaceFields
                parts={resultParts}
                catalogs={catalogs}
                catalogsCut={catalogsCut}
                catalogsError={catalogsError}
                onCatalogsRetry={onCatalogsRetry}
                schemas={schemas[resultParts.catalog]}
                onSchemasRetry={() => onSchemasRetry(resultParts.catalog)}
                onChange={(parts) => { setSpec((prev) => withResultTable(prev, parts)); setOutputCheck(null); }}
                onCreate={createPlace}
              />
            </ResultTableStep>
          </Advanced>
        )}

        {foldLine('fresh', FRESH_LABEL, freshness === 'off' ? 'Run once now' : freshLabel)}
        {shows('fresh') && isOpenSection('fresh') && (
          <section className="space-y-2" aria-label={FRESH_LABEL}>
            <Advanced open={advanced.fresh || sectionErrors('schedule', spec, extras).length > 0} onToggle={() => toggleAdvanced('fresh')} what={FRESH_LABEL}
              summary={freshness === 'off' ? 'Keep it fresh: off, it runs once now' : `Keep it fresh: ${freshLabel}`}>
              <p className="text-xs text-text-secondary">{FRESH_HELP}</p>
              <p data-run-it="" className="text-[12px] text-text-secondary">{RUN_IT_TITLE}</p>
              <div data-choice="freshness" className="space-y-2">
              <OptionCards label="Keep it fresh" columns={3}
                value={freshness} onChange={(id) => setSpec((prev) => withFreshness(prev, id))}
                options={[...FRESHNESS_OPTIONS, ...(freshness === 'custom' ? [{ id: 'custom', label: 'Custom' }] : [])].map((o) => ({ id: o.id, label: o.label, icon: FRESH_ICONS[o.id] || CalendarClock,
                  disabled: o.id === 'custom', detail: <Recommended best={best.freshness} id={o.id} why={false} /> }))} />
              </div>
              <p className="text-xs text-text-tertiary">
                {freshness === 'off'
                  ? 'It runs once now. Turn this on later to keep the results current.'
                  : `Starts after the first run works. Cost: ${costHint(spec, { scheduleSaid: true })}`}
              </p>
            </Advanced>
          </section>
        )}

        {foldLine('schedule', 'Schedule', spec.schedule.enabled ? cronInWords(spec.schedule.cron, spec.schedule.timezone) : 'not scheduled')}
        {shows('schedule') && isOpenSection('schedule') && (
          <>
            <div className="space-y-3">
              <SettingRow label="Schedule (Quartz cron)" value={cronInWords(spec.schedule.cron, spec.schedule.timezone)} changeLabel="schedule">
                <Field label="Cron (Quartz)">
                  <input dir="auto" className={inputCls} value={spec.schedule.cron} onChange={(e) => patch('schedule.cron', e.target.value)} />
                  {String(spec.schedule.cron || '').trim() && cronProblem(spec.schedule.cron) ? (
                    <p className="text-xs text-error-fg">Not a valid Quartz cron: {cronProblem(spec.schedule.cron)}</p>
                  ) : (
                    <p className="text-xs text-text-tertiary">Runs {cronInWords(spec.schedule.cron, spec.schedule.timezone)}{spec.schedule.enabled ? '' : ' once Keep it fresh is on'}</p>
                  )}
                </Field>
              </SettingRow>
              {trainsModel && (
                <SettingRow label="Retrain" value={spec.config.profiles?.retrain?.every_runs ? `every ${spec.config.profiles.retrain.every_runs} runs` : 'go/inspire sets it'} changeLabel="retrain">
                  <div className="grid grid-cols-2 gap-2">
                    <ProfileInput spec={spec} path="retrain.every_runs" onChange={setProfile} />
                    <ProfileInput spec={spec} path="retrain.drift_threshold" onChange={setProfile} />
                  </div>
                </SettingRow>
              )}
            </div>
          </>
        )}

        {stepId === 'how' && mode === 'mvp' && <BuildChoice build={build} onChange={chooseBuild} best={best.build} />}

        {stepId === 'delivery' && mode === 'mvp' && (
          <>
            <section className="space-y-2" aria-label={DELIVERY_LABEL}>
              <div className="flex flex-wrap items-baseline gap-x-2">
                <h3 className="text-sm font-semibold text-text-primary">{DELIVERY_QUESTION}</h3>
                <p className="text-xs text-text-tertiary">Pick one or more. Genie builds each one for you.</p>
              </div>
              <div data-choice="outputs" data-choice-multi="" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div data-output="app" className="border rounded-lg p-3 space-y-2 border-db-red/50 bg-db-red-50/40">
                  <div className="flex items-start gap-3">
                    <span className="flex-1">
                      <span className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                        <AppWindow size={14} /> {APP_CARD.label} <Lock size={14} className="text-text-tertiary" aria-hidden="true" />
                      </span>
                      <span className="block text-xs mt-1 text-text-secondary">{APP_CARD.blurb} {APP_NEXT_NOTE}</span>
                    </span>
                  </div>
                  {blocks.app && <div className="ps-7"><BlockedReason block={blocks.app} id="app" /></div>}
                  {!context?.assets?.app && appRefusal?.offer && (
                    <div className="ps-7 space-y-1.5 text-xs">
                      <GrantList label="Grant go/inspire can run for new Apps" items={appRefusal.offer.grants} />
                      <Button type="button" disabled={granting} onClick={grantNewApps}
                        >
                        {granting ? 'Granting with your sign-in' : NEW_APPS_ACCESS_ACTION}
                      </Button>
                    </div>
                  )}
                  {newAppsGrant && (
                    <div role="status" aria-label="New Apps access result" className="ps-7 space-y-1 text-xs text-text-secondary">
                      <p>{newAppsGrant.text}</p>
                      <GrantList label="Grants go/inspire ran for new Apps" items={newAppsGrant.ran} />
                    </div>
                  )}
                  {(context?.gone_assets || []).includes('app') && <p className="ps-7 text-xs text-text-secondary">{goneAssetText(IMPLEMENT_OUTPUTS.find((o) => o.id === 'app')?.label, context.assets.app)}</p>}
                </div>
                {IMPLEMENT_OUTPUTS.filter((item) => OPTIONAL_OUTPUTS.includes(item.id)).map((item) => {
                  const Icon = ICONS[item.id];
                  const on = spec.outputs[item.id];
                  const noAppAccess = item.id === 'app' && !context?.assets?.app && Boolean(appRefusal);
                  const block = blocks[item.id];
                  const cannot = Boolean(block);
                  const lockedWhileChecking = checksBusy && Boolean(blockedAtVerdict[item.id]);
                  const tileChecks = (TILE_CHECKS[item.id] || []).map((k) => [k, preflight?.checks?.[k]])
                    .filter(([, v]) => v && !v.ok && on);
                  const mergeable = on && item.id !== 'app' && MERGE_OUTPUTS.includes(item.id) && !held[item.id];
                  const gone = on && (context?.gone_assets || []).includes(item.id);
                  const holding = sharedHolding(item.id, shared, liveCheck);
                  // REQ-325: a click on the card outside its label (the padding, the gaps) ticks it too; a click on a control inside it keeps its own action.
                  const cardClick = (e) => {
                    if (cannot && !on) return;
                    if (e.target.closest(CARD_CONTROL_SELECTOR)) return;
                    toggleOutput(item.id, !on);
                  };
                  return (
                    <div key={item.id} data-output={item.id} data-blocked={cannot ? '' : undefined} onClick={cardClick} className={`border rounded-lg p-3 space-y-2 ${on ? 'border-db-red/50 bg-db-red-50/40' : 'border-border'} ${cannot && !on ? 'border-dashed bg-bg cursor-not-allowed' : 'cursor-pointer'}`}>
                      <div className="relative">
                        <button data-variant="secondary" type="button" role="checkbox" aria-checked={on} data-output-card={item.id} disabled={(cannot || lockedWhileChecking) && !on} onClick={() => toggleOutput(item.id, !on)} className="flex w-full items-start gap-3 text-start glow-focus">
                          <span className="flex-1">
                            <span className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                              <Icon size={14} /> {item.label}
                            </span>
                            <span className="block text-xs mt-1 text-text-secondary">
                              {item.blurb}
                            </span>
                            {cannot && on && <span className="block text-xs mt-1 text-error-fg">It cannot be built, so turn it off.</span>}
                            <span className="block mt-1"><Recommended best={best.output} id={item.id} /></span>
                          </span>
                          {on && <Check size={16} aria-hidden data-option-check="" className="shrink-0 text-db-red-fg" />}
                        </button>
                      </div>
                      {cannot && <div className="ps-7"><BlockedReason block={block} id={item.id} /></div>}
                      {noAppAccess && appRefusal.offer && (
                        <div className="ps-7 space-y-1.5 text-xs">
                          <GrantList label="Grant go/inspire can run for new Apps" items={appRefusal.offer.grants} />
                          <Button type="button" disabled={granting} onClick={grantNewApps}
                            >
                            {granting ? 'Granting with your sign-in' : NEW_APPS_ACCESS_ACTION}
                          </Button>
                        </div>
                      )}
                      {item.id === 'app' && newAppsGrant && (
                        <div role="status" aria-label="New Apps access result" className="ps-7 space-y-1 text-xs text-text-secondary">
                          <p>{newAppsGrant.text}</p>
                          <GrantList label="Grants go/inspire ran for new Apps" items={newAppsGrant.ran} />
                        </div>
                      )}
                      {gone && <p className="ps-7 text-xs text-text-secondary">{goneAssetText(item.label, context.assets[item.id])}</p>}
                      {mergeable && (
                        <MergeChoice
                          name={item.id}
                          label={item.label}
                          chosen={spec.outputs.merge[item.id]}
                          targets={targets}
                          targetsError={targetsError} onTargetsRetry={onTargetsRetry}
                          onPick={(target) => setSpec((prev) => withMergeTarget(prev, item.id, target))}
                        />
                      )}
                      {on && item.id === 'alert' && (
                        <p className="ps-7 text-xs text-text-secondary">
                          {(spec.outputs.alert_recipients || []).length
                            ? `Emails ${spec.outputs.alert_recipients.join(', ')} when ${alertTriggerText(spec.outputs)}.`
                            : standard ? 'Nobody gets it yet: add an email below.' : 'Nobody gets it yet: add an email under Change delivery settings.'}
                        </p>
                      )}
                      {on && item.id === 'alert' && standard && (
                        <div className="ps-7">
                          <Field label="Email recipients (comma separated)">
                            <ListInput className={inputCls} separator="," value={spec.outputs.alert_recipients} onChange={(list) => patch('outputs.alert_recipients', list)} />
                          </Field>
                        </div>
                      )}
                      {on && item.id === 'alert' && <DigestChoice outputs={spec.outputs} onChange={(checked) => setSpec((prev) => withDigest(prev, checked))} />}
                      {tileChecks.map(([k, v]) => <div key={k} className="ps-7"><CheckLine check={v} label={PREFLIGHT_LABELS[k] || k} /></div>)}
                      {!on && context?.assets?.[item.id] && (
                        <div className="ps-7 space-y-1 text-xs">
                          <p className="text-text-secondary">This use case already has {ASSET_NOUNS[item.id]}. What should happen to it?</p>
                          <div data-choice={`removed-${item.id}`} className="flex flex-wrap items-baseline gap-3">
                            <label><input type="radio" value="delete" checked={spec.removed_outputs[item.id] === 'delete'} onChange={() => patch('removed_outputs', { ...spec.removed_outputs, [item.id]: 'delete' })} /> {holding ? takeOutText(holding) : 'Delete it'}</label>
                            <label><input type="radio" value="keep" checked={spec.removed_outputs[item.id] !== 'delete'} onChange={() => patch('removed_outputs', { ...spec.removed_outputs, [item.id]: 'keep' })} /> Keep it unmanaged</label>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>


            {!standard && ['dashboard', 'genie_space', 'app', 'alert'].some((o) => spec.outputs[o]) && (
              <Advanced open={advanced.delivery} onToggle={() => toggleAdvanced('delivery')} what="delivery settings" summary="Dashboard name and filters, Genie Agent, App and alert recipients">
                {spec.outputs.dashboard && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-text-tertiary">Dashboard</h4>
                    <input dir="auto" className={inputCls} placeholder="Dashboard name" value={spec.outputs.dashboard_name} onChange={(e) => patch('outputs.dashboard_name', e.target.value)} />
                    <ListInput className={inputCls} placeholder="Filter widgets, comma separated" separator="," value={spec.outputs.dashboard_filters} onChange={(list) => patch('outputs.dashboard_filters', list)} />
                  </div>
                )}
                {spec.outputs.genie_space && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-text-tertiary">Genie Agent</h4>
                    <input dir="auto" className={inputCls} placeholder="Agent name" value={spec.outputs.genie_space_name} onChange={(e) => patch('outputs.genie_space_name', e.target.value)} />
                    <ListInput multiline className={inputCls} rows={4} placeholder="Up to 5 questions, one per line" separator={'\n'} value={spec.outputs.genie_questions} onChange={(list) => patch('outputs.genie_questions', list.slice(0, 5))} />
                  </div>
                )}
                {spec.outputs.app && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-text-tertiary">App</h4>
                    <textarea dir="auto" className={inputCls} rows={3} placeholder="What the App should let people do" value={spec.outputs.app_purpose} onChange={(e) => patch('outputs.app_purpose', e.target.value)} />
                    {!joinsApp(spec) && (
                      <>
                        <Field label={APP_OWNERS_LABEL}>
                          <ListInput className={inputCls} separator="," value={spec.outputs.app_owners} onChange={(list) => patch('outputs.app_owners', list)} />
                        </Field>
                        <p className="text-xs text-text-tertiary">{APP_OWNERS_HELP}</p>
                      </>
                    )}
                  </div>
                )}
                {spec.outputs.alert && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-text-tertiary">Alert</h4>
                    <input dir="auto" className={inputCls} placeholder="Alert name" value={spec.outputs.alert_name} onChange={(e) => patch('outputs.alert_name', e.target.value)} />
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-text-secondary">
                      <span>Fire when</span>
                      <select className={`${inputBase} w-auto`} value={spec.outputs.alert_tiers} onChange={(e) => patch('outputs.alert_tiers', e.target.value)}>
                        {ALERT_TIER_OPTIONS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                      </select>
                      <span>rows in the latest run are</span>
                      <select className={`${inputBase} w-auto`} value={spec.outputs.alert_operator} onChange={(e) => patch('outputs.alert_operator', e.target.value)}>
                        {(spec.outputs.alert_threshold_basis === 'baseline' ? Object.keys(ALERT_BASELINE_DIRECTIONS) : ALERT_OPERATORS).map((op) => <option key={op} value={op}>{ALERT_OPERATOR_WORDS[op]}</option>)}
                      </select>
                      <input type="number" min="0" step="1" className={`${inputBase} w-24`} value={spec.outputs.alert_threshold} onChange={(e) => patch('outputs.alert_threshold', e.target.value)} />
                      <span>compared with</span>
                      <select
                        className={`${inputBase} w-auto`}
                        value={spec.outputs.alert_threshold_basis || 'fixed'}
                        onChange={(e) => {
                          patch('outputs.alert_threshold_basis', e.target.value);
                          if (e.target.value === 'baseline' && !baselineOperatorOk(spec.outputs.alert_operator)) {
                            patch('outputs.alert_operator', '>=');
                          }
                        }}
                      >
                        {ALERT_THRESHOLD_BASES.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
                      </select>
                    </div>
                    <p className="text-xs text-text-tertiary">Fires when {alertTriggerText(spec.outputs)}. {ALERT_TIER_HELP}</p>
                    <textarea dir="auto"
                      className={inputCls}
                      rows={2}
                      placeholder="Optional: also fire when ... (plain words, for example 'refunds above 10 today'). Genie turns it into SQL that reads only this use case's tables."
                      value={spec.outputs.alert_condition_text}
                      onChange={(e) => patch('outputs.alert_condition_text', e.target.value)}
                    />
                    <Field label="Email recipients (comma separated)">
                      <ListInput className={inputCls} separator="," value={spec.outputs.alert_recipients} onChange={(list) => patch('outputs.alert_recipients', list)} />
                    </Field>
                    <ClearsChoice outputs={spec.outputs} onChange={(checked) => setSpec((prev) => withClears(prev, checked))} />
                    <div className="space-y-1">
                      <span className="text-xs font-bold uppercase tracking-[0.18em] text-text-tertiary">Slack, Teams and other destinations</span>
                      {destinations === null && <p className="text-xs text-text-tertiary"><Loader2 size={14} className="inline animate-spin" /> Loading destinations…</p>}
                      {destinationsError && <PlainMessage text={`go/inspire could not list the notification destinations: ${destinationsError}`} after="Use email recipients." onRetry={onDestinationsRetry} copy data-destinations-error="" className="text-xs text-text-tertiary" />}
                      {destinations && !destinationsError && destinations.length === 0 && (
                        <p className="text-xs text-text-tertiary">This workspace has no notification destinations. A workspace admin can add Slack or Teams ones.</p>
                      )}
                      {(destinations || []).map((d) => {
                        const picked = chosenDestinations.some((x) => x.id === d.id);
                        return (
                          <label key={d.id} className="flex items-center gap-2 text-[12px]">
                            <input
                              type="checkbox"
                              checked={picked}
                              onChange={() => patch('outputs.alert_destinations', picked
                                ? chosenDestinations.filter((x) => x.id !== d.id)
                                : [...chosenDestinations, { id: d.id, name: d.name }])}
                            />
                            {d.name} <span className="text-text-tertiary">{d.type.replace(/_/g, ' ')}</span>
                          </label>
                        );
                      })}
                    </div>
                    <p className="text-xs text-text-tertiary">
                      It checks the result after each scheduled or full run and notifies only when the condition holds, once per run. Preview runs never send it. Groups cannot get alert emails: add their members or a destination.
                    </p>
                  </div>
                )}
                <div className="space-y-2">
                  <Field label="Share with">
                    <div className="flex gap-2">
                      <select aria-label="Share with kind" className={inputCls} value={principalKind} onChange={(e) => { setPrincipalKind(e.target.value); setPrincipals([]); }}>
                        {PRINCIPAL_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
                      </select>
                      <input dir="auto" className={inputCls} placeholder={principalKind === 'user' ? 'Search users' : 'Search groups'} value={principalQ} onChange={(e) => setPrincipalQ(e.target.value)} />
                    </div>
                  </Field>
                  <div className="flex flex-wrap gap-1">
                    {(spec.sharing.principals || []).map((p) => (
                      <button data-variant="secondary" data-draft-change=""
                        key={`${p.type}:${p.name}`}
                        type="button"
                        className="text-xs border border-border rounded-full px-2 py-0.5"
                        onClick={() => patch('sharing.principals', spec.sharing.principals.filter((x) => x.name !== p.name))}
                      >
                        {p.name} ×
                      </button>
                    ))}
                  </div>
                  {principals.map((p) => (
                    <button data-variant="secondary" data-draft-change=""
                      key={`${p.type}:${p.name}`}
                      type="button"
                      className="block text-xs text-text-secondary hover:text-db-red-fg"
                      onClick={() => {
                        if (spec.sharing.principals.some((x) => x.name === p.name && x.type === p.type)) return;
                        patch('sharing.principals', [...spec.sharing.principals, { type: p.type, name: p.name }]);
                      }}
                    >
                      {p.display} ({p.type})
                    </button>
                  ))}
                </div>
              </Advanced>
            )}
          </>
        )}

        {spec.outputs.app && foldLine('app_place', 'Where it lives', spec.outputs.app_name || 'not named yet')}
        {shows('app_place') && spec.outputs.app && isOpenSection('app_place') && (
          <AppPlacementStep
            spec={spec}
            targets={targets}
            targetsError={targetsError} onTargetsRetry={onTargetsRetry}
            heldApp={held.app || ''}
            scope={placeScope}
            warehouses={warehouses}
            warehousesError={warehousesError} onWarehousesRetry={onWarehousesRetry}
            warehouseCheck={preflight?.checks?.app_warehouse || null}
            lakebase={lakebase}
            nameCheck={preflight?.checks?.app_name || null}
            placeSet={placeSet}
            onJoin={(target) => { setPlaceSet('person'); setSpec((prev) => withMergeTarget(prev, 'app', target)); }}
            onNew={(placement) => {
              setPlaceSet(targets === null && placement !== APP_INSIDE ? 'waiting' : 'person');
              setSpec((prev) => withNewApp(prev, placement, targets, placeScope));
            }}
            onName={nameApp}
            onWarehouse={(id) => setSpec((prev) => withAppWarehouse(prev, id))}
            warehouseOpen={advanced.app}
            onWarehouseToggle={() => toggleAdvanced('app')}
            moveNote={moveNote}
            onKeep={() => { setPlaceSet('person'); setSpec((prev) => withHeldApp(prev, savedOutputs)); }}
            best={{ target: best.appTarget, policy: best.appPolicy, held: best.heldApp }}
          />
        )}

        {foldLine('app_access', 'Who sees which rows', ACCESS_SHORT[spec.outputs.app_access] || 'not picked yet')}
        {shows('app_access') && isOpenSection('app_access') && (
          steps[stepIndex].advanced.includes('app_access') ? (
            <Advanced open={advanced.app_access} onToggle={() => toggleAdvanced('app_access')} what="who sees which rows in the App"
              summary={`Who sees which rows: ${ACCESS_SHORT[spec.outputs.app_access] || 'not picked yet'}`}>
              <AppAccessStep spec={spec} policied={policied} onAccess={(access) => setSpec((prev) => withAppAccess(prev, access))} best={{ access: best.appAccess }} />
            </Advanced>
          ) : (
            <AppAccessStep spec={spec} policied={policied} onAccess={(access) => setSpec((prev) => withAppAccess(prev, access))} best={{ access: best.appAccess }} />
          )
        )}

        {foldLine('app_storage', APP_STORAGE_LABEL, warehouseLabel(warehouses, appWarehouseOf(spec)) || 'not picked yet')}
        {shows('app_storage') && isOpenSection('app_storage') && (
          <AppStorageStep
            spec={spec}
            lakebase={lakebase}
            warehouses={warehouses}
            warehousesError={warehousesError} onWarehousesRetry={onWarehousesRetry}
            warehouseCheck={preflight?.checks?.app_warehouse || null}
            onWarehouse={(id) => setSpec((prev) => withAppWarehouse(prev, id))}
          />
        )}

        {foldLine('app_features', 'What people can do', APP_OPTIONS.filter((o) => spec.outputs.app_options[o.id]).map((o) => o.label).join(', ') || 'nothing')}
        {shows('app_features') && isOpenSection('app_features') && (
          <AppFeaturesStep
            spec={spec}
            onOption={(key, value) => setSpec((prev) => withAppOption(prev, key, value))}
            best={{ option: best.appOption, replace: best.replaceEdits }}
          />
        )}

        {foldLine('app_experience', APP_EXPERIENCE_QUESTION, APP_EXPERIENCE_CHOICES.find((c) => c.id === (spec.outputs.app_options.experience || experienceDefault(spec)))?.label || '')}
        {shows('app_experience') && isOpenSection('app_experience') && (
          <AppExperienceStep spec={spec} onOption={(key, value) => setSpec((prev) => withAppOption(prev, key, value))} />
        )}

        {foldLine('app_pages', 'Pages', `${Object.values(appScreensOf(spec)).filter(Boolean).length} of ${APP_SCREENS.length} pages on`)}
        {shows('app_pages') && isOpenSection('app_pages') && (
          <AppPagesStep spec={spec} look={look} view={lookView} onView={setLookView} open={advanced.app_pages} onToggle={() => toggleAdvanced('app_pages')}
            onPage={(id, on) => setSpec((prev) => withAppPage(prev, id, on))} />
        )}

        {foldLine('app_look', 'App look', lookText({ ...APP_LOOK_DEFAULT, ...(spec.outputs.app_look || {}) }))}
        {shows('app_look') && isOpenSection('app_look') && (
          <AppLookStep
            spec={spec}
            look={look}
            lookError={lookError}
            onLookRetry={onLookRetry}
            palette={palette}
            title={title}
            stake={sampleStake}
            onLook={(key, value) => setSpec((prev) => withAppLook(prev, key, value))}
            dates={chartDates}
            onChart={(id, on) => setSpec((prev) => withAppChart(prev, id, on, look, chartDates))}
            onInspireCharts={() => setSpec((prev) => withInspireCharts(prev))}
            best={{ layout: best.layout }}
            view={lookView}
            onView={setLookView}
          />
        )}

        {stepId === SUMMARY_STEP.id && (
          <>
            {readinessText(readiness, readiness?.scope) && (
              <p className="text-xs text-text-secondary">{readinessText(readiness, readiness.scope)}</p>
            )}
            <p data-built-sentence="" className="text-sm font-semibold text-text-primary">{builtSentence(spec)}</p>
            <MvpValuePanel key={measureKey} uc={uc} sessionId={sessionId} settings={settings} apiFetch={apiFetch} apiPostJson={apiPostJson}
              measure={{ rows: measureRows(spec), values: measureAnswersOf(spec), open: measureOpen,
                onKeep: (snapshot) => setSpec((prev) => specWithMeasure(prev, snapshot)),
                editor: <><Spent onMount={() => setMeasureOpen('')} /><StakeQuestions spec={spec} setSpec={setSpec} moneyParts={moneyParts} moneyActive={moneyActive} setMoneyPart={setMoneyPart}
                  profile={scopeProfile.profile} moneyApi={moneyApi.current} kpiOptions={kpiOptions} trackedKpi={trackedKpi} best={best}
                  before={context?.latest ? kpiTargetOf(context.latest.spec_json) : null} /></> }} />
            {shows('vibes') && (
              <VibesPanel spec={spec} built={built} live={liveFor} isLive={liveAppVersion(context?.history) != null} next={(context?.latest?.spec_version ?? 0) + 1} blocks={blocks} onChange={(value) => patch('vibes', value)}
                onPrevious={(choice) => patch('vibe_previous', choice)} />
            )}
            <section aria-label="What go/inspire picked" data-picked-summary="" className="bg-bg border border-border rounded-lg p-4 space-y-3">
              <dl className="grid grid-cols-1 sm:grid-cols-[10rem_1fr_auto] gap-x-4 gap-y-2 text-[12px]">
                {summaryRows.map((row) => (
                  <div key={row.id} data-picked-row={row.id} className="contents">
                    <dt className="text-text-tertiary">{row.label}</dt>
                    <dd data-picked-value="" className="text-text-primary break-words">
                      {row.value}
                      {hiddenErrors(row).map((e, i) => <span key={i} data-picked-error="" className="block text-error-fg">{e}</span>)}
                    </dd>
                    <dd>
                      {hiddenRow(row) ? <button data-variant="secondary" type="button" data-picked-advanced={row.step} className="inline-flex min-h-6 items-center text-xs font-medium text-db-red-fg hover:underline glow-focus outline-offset-2"
                        aria-label={`Change ${row.label} in Advanced`} onClick={() => changeInAdvanced(row)}>Change in Advanced</button>
                      : (row.step !== SUMMARY_STEP.id || row.part) && <button data-variant="secondary" type="button" data-picked-change={row.step} className="inline-flex min-h-6 items-center text-xs font-medium text-db-red-fg hover:underline glow-focus outline-offset-2"
                        aria-label={`Change ${row.label}`} onClick={() => changeStep(row.step, row.part)}>Change</button>}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="space-y-2" aria-label="Settings you rarely change">
              <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-text-tertiary">Rarely changed</h4>
              <SettingRow label="Timezone" value={spec.schedule.timezone || 'UTC'} changeLabel="timezone">
                <Field label="Timezone">
                  <input dir="auto" className={inputCls} value={spec.schedule.timezone} onChange={(e) => patch('schedule.timezone', e.target.value)} />
                </Field>
              </SettingRow>
              <SettingRow label="Failure emails" value={(spec.schedule.failure_emails || []).join(', ') || 'none (no one is emailed)'} changeLabel="failure emails">
                <Field label="Failure emails (comma separated; leave empty to email no one)">
                  <ListInput className={inputCls} separator="," value={spec.schedule.failure_emails} onChange={(list) => patch('schedule.failure_emails', list)} />
                </Field>
              </SettingRow>
            </section>
            {notebookEdit && (
              <label className="flex items-start gap-2 text-[12px] border border-warning/40 rounded-lg p-3">
                <input type="checkbox" className="mt-0.5" checked={Boolean(spec.confirm_notebook_overwrite)} onChange={(e) => patch('confirm_notebook_overwrite', e.target.checked)} />
                <span>
                  Overwrite the edits made to the notebook
                  {notebookEdit.edited_at ? ` on ${new Date(notebookEdit.edited_at).toLocaleString()}` : ''}
                  <span className="block text-text-tertiary">Leave it off to keep them: then change only the outputs or the schedule.</span>
                  {plan?.summary?.refill && !spec.confirm_notebook_overwrite && (
                    <span className="block text-warning-fg">This version rebuilds the notebook, so it stops and asks again unless you tick this.</span>
                  )}
                </span>
              </label>
            )}

            {folderWarning && <p role="note" aria-label="Where go/inspire saves the MVP" className="text-xs text-warning-fg">{folderWarning}</p>}
            {plan?.summary?.app_reads?.text && (
              <PlainMessage as="p" role="note" aria-label="Data the new App cannot read" data-app-reads-warning="" className="text-xs text-warning-fg" copy
                text={plan.summary.app_reads.text} extra={[...new Set([...(plan.summary.app_reads.grants || []), ...(plan.summary.app_reads.tables || []).flatMap((t) => t.grants || [])])]} />
            )}
            {generalChecks.some(([, v]) => !v.ok || v.warn) && (
              <section className="space-y-1" aria-label="Access checks">
                {generalChecks.filter(([, v]) => !v.ok || v.warn).map(([k, v]) => <CheckLine key={k} check={v} label={PREFLIGHT_LABELS[k] || k.replace(/_/g, ' ')} />)}
              </section>
            )}

            <Advanced open={advanced.summary} onToggle={() => toggleAdvanced('summary')} what="checks and plan" summary="Version plan, permission checks and cost hint">
              {plan && (
                <div className="space-y-1">
                  <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-text-tertiary">
                    {plan.based_on_version ? `Version ${plan.spec_version}, edited from version ${plan.based_on_version}` : `Version ${plan.spec_version}`}
                  </h4>
                  {planLines(plan.summary, { shared, live: liveCheck }).map((line) => <p key={line} className="text-[12px] text-text-secondary">{line}</p>)}
                  {(plan.warnings || []).map((line) => <p key={line} data-plan-warning="" className="text-[12px] text-warning-fg">{line}</p>)}
                </div>
              )}
              {checkEntries.length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-text-tertiary">
                    Permission checks
                  </h4>
                  {checkEntries.map(([k, v]) => <CheckLine key={k} check={v} label={PREFLIGHT_LABELS[k] || k.replace(/_/g, ' ')} />)}
                </div>
              )}
              <p className="text-xs text-text-tertiary">Cost hint: {costHint(spec)}</p>
            </Advanced>
          </>
        )}
        {shows('vibes') && collectedNote && (
          <p role="status" data-collected-vibes="" className="mb-3 text-xs text-text-secondary bg-bg border border-border rounded-md px-3 py-2">{collectedNote}</p>
        )}
        {shows('vibes') && firstRunUnrecorded && !scopeSteps.firstRun && scopeProfile.state !== 'loading' && (
          <p role="note" data-first-run-unrecorded="" className="mb-3 text-xs text-text-secondary bg-bg border border-border rounded-md px-3 py-2">
            {RUN_SCOPE_UNRECORDED_HIDDEN}
          </p>
        )}
      </div>

      <footer className="border-t border-border px-6 py-3 space-y-2">
        {unchanged && (
          <div role="note" aria-label="Nothing to build" className="bg-bg-subtle border border-border rounded-md px-3 py-2 flex items-center justify-between gap-3">
            <p className="text-xs text-text-secondary">
              Nothing changed since version {plan.based_on_version}, so there is nothing new to build. Change a choice in any step to
              build version {plan.spec_version}, or go to the Build page to rebuild an output or preview a re-run.
            </p>
            <label className="flex items-start gap-2 text-xs text-text-primary">
              <input type="checkbox" className="mt-0.5" data-rebuild-as-is="" checked={rebuildAsIs} onChange={(e) => setRebuildAsIs(e.target.checked)} />
              <span>{REBUILD_AS_IS_NOTE}</span>
            </label>
            {onOpenBuild && (
              <button data-variant="secondary" type="button" className="shrink-0 text-xs font-semibold text-db-red-fg hover:underline" onClick={() => onOpenBuild(plan.use_case_id)}>
                Go to the Build page
              </button>
            )}
          </div>
        )}
        {appRenamed?.to === spec.outputs.app_name && buildStep && (
          <p role="note" data-app-renamed="" className="text-xs text-text-secondary">{appRenamed.text}</p>
        )}
        {lastStep && lastNameShown && spec.outputs.app && !spec.outputs.merge?.app && (
          <div data-last-app-name="" className="bg-bg-subtle border border-border rounded-md px-3 py-2">
            <AppNameField name={spec.outputs.app_name || ''} nameCheck={appNameShown} onName={nameApp} />
          </div>
        )}
        {lastStep && moveNote && (
          <p role="note" aria-label="Before you start" data-plan-move-note=""
            className="bg-warning-bg border border-warning/30 rounded-md px-3 py-2 text-xs font-medium text-warning-fg">{moveNote}</p>
        )}
        {stepId === 'data' && sourceTables.length > 0 && (
          <div aria-label="Table scope" data-table-scope-notes="" className="bg-bg-subtle border border-border rounded-md px-3 py-2 text-xs text-text-secondary space-y-1">
            <p className="font-semibold text-text-primary">What go/inspire reads from each table</p>
            <ul className="list-disc ps-4">
              {sourceTables.map((table) => {
                const entry = scopeEntryOf(dataScope, table);
                const kept = entry ? normalizeTableScope(entry).columns : [];
                return (
                  <li key={table} data-scope-table={table}>
                    {table}: {entry ? tableScopeSummary(entry) : 'all columns, all rows'}{kept.length ? ` (columns: ${kept.join(', ')})` : ''}
                  </li>
                );
              })}
            </ul>
            {carriedRowFilters > 0 && (
              <div data-discover-filters="" className="pt-1 space-y-1.5">
                <p className="text-text-primary">Row filters from Discover. Remove one, or read whole data.</p>
                <ul className="flex flex-wrap gap-1.5">
                  {sourceTables.flatMap((table) => normalizeTableScope(scopeEntryOf(dataScope, table) || {}).rows.map((row, i) => {
                    const text = rowFilterText(row);
                    return (
                      <li key={`${table}-${text}-${i}`} data-scope-chip={table} className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-text-primary">
                        <span>{text} on {table}</span>
                        <button data-variant="secondary" type="button" aria-label={`Remove row filter ${text} on ${table}`} data-scope-chip-remove=""
                          onClick={() => setDataScope(withoutTableRow(dataScope, table, i))} className="hover:text-db-red-fg">
                          <X size={14} />
                        </button>
                      </li>
                    );
                  }))}
                </ul>
                <div className="flex flex-wrap items-center gap-2">
                  <button data-variant="secondary" type="button" data-whole-data="" aria-pressed={wholeChosen} disabled={wholeChosen}
                    onClick={() => setDataScope(wholeTableScopes(dataScope))}
                    className="px-2.5 py-1 rounded-md border border-border font-semibold text-text-primary disabled:text-db-red-fg disabled:border-db-red-fg">Whole data</button>
                  {wholeChosen && <span data-whole-data-note="">Whole data: the build reads every row of each table. The columns stay as Discover read them.</span>}
                  {scopeChosen && (
                    <button data-variant="secondary" type="button" data-discover-filters-restore="" onClick={() => setDataScope(null)} className="font-semibold text-db-red-fg hover:underline">Use the Discover filters again</button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
        {readiness?.warning && (
          <p role="note" aria-label="Rows to work with" data-empty-table-warning=""
            className="bg-warning-bg border border-warning/30 rounded-md px-3 py-2 text-xs font-medium text-warning-fg">{readiness.warning}</p>
        )}
        {tooFewRows && (
          <p role="note" data-too-few-rows="" className="bg-warning-bg border border-warning/30 rounded-md px-3 py-2 text-xs font-medium text-warning-fg">{tooFewRows}</p>
        )}
        {schemaJob?.text && stepIndex > steps.findIndex((x) => x.id === 'data') && (
          <p role="status" data-schema-job={schemaJob.state} className="bg-bg-subtle border border-border rounded-md px-3 py-2 text-xs text-text-secondary">{schemaJob.text}</p>
        )}
        {stepId === 'data' && Object.values(columnsErrors).filter((e) => permanentPickProblem(e) === 'metric_view').map((note) => (
          <p key={note} role="note" data-metric-view-note="" className="bg-warning-bg border border-warning/30 rounded-md px-3 py-2 text-xs font-medium text-warning-fg">{note}</p>
        ))}
        {stepId === 'data' && Object.values(columnsErrors).filter((e) => permanentPickProblem(e) === 'unknown_type').map((note) => (
          <p key={note} role="note" data-unusable-table-note="" className="bg-warning-bg border border-warning/30 rounded-md px-3 py-2 text-xs font-medium text-warning-fg">{note}</p>
        ))}
        {Object.values(checkNotes).filter(Boolean).map((note) => (
          <p key={note} role="note" data-check-note="" className="bg-warning-bg border border-warning/30 rounded-md px-3 py-2 text-xs text-warning-fg">{note}</p>
        ))}
        {lastStep && (accessVerdict === 'error' || accessVerdict === 'unknown') && (
          <div role="alert" data-access-verdict={accessVerdict} className="flex items-center justify-between gap-3 bg-error-bg border border-error/20 rounded-md px-3 py-2 text-xs text-error-fg">
            <span>{ACCESS_UNKNOWN}</span>
            <button data-variant="secondary" type="button" data-access-retry="" className="font-semibold underline" onClick={checkAgain}>Try again</button>
          </div>
        )}
        {waitingTables.length > 0 && <WaitingForAccess tables={waitingTables} onRetry={submit} />}
        {footerErrors.length > 0 && (
          <div role="alert" className="bg-error-bg border border-error/20 rounded-md px-3 py-2 space-y-0.5">
            {footerErrors.map((e, i) => {
              const place = fieldPlaces.find(([text]) => text === e);
              return <PlainMessage key={`${i}-${e}`} text={e} onRetry={footerRetry.get(e) || null} copy={footerRetry.has(e)} className="text-xs text-error-fg"
                actions={place ? <button type="button" data-go-to-field={place[1]} onClick={() => goToField(place[2])} className="text-xs font-semibold text-db-red-fg underline">Go to {place[1]}</button> : null} />;
            })}
          </div>
        )}
        {missingSourcePick(missingTables, steps) && (
          <button data-variant="secondary" type="button" data-pick-replacement="" className="self-start text-xs font-semibold text-primary underline"
            onClick={() => { const pick = missingSourcePick(missingTables, steps); if (pick.build) chooseBuild(pick.build); changeStep(pick.step); openFoldSection('data'); setDataChoice('sources'); }}>{missingSourcePick(missingTables, steps).label}</button>
        )}
        <div className="flex items-center justify-between gap-3">
          <button data-variant="secondary"
            type="button"
            className={`inline-flex min-h-6 items-center gap-1 text-xs text-text-secondary ${stepIndex === 0 ? 'invisible' : ''}`}
            disabled={stepIndex === 0 || busy}
            onClick={() => { setErrors([]); if (foldPanels.indexOf(foldActive) > 0) openFoldSection(foldPanels[foldPanels.indexOf(foldActive) - 1]); else setStep(steps[stepIndex - 1].id); }}
          >
            <ChevronLeft size={14} /> Back
          </button>
          <div className="flex items-center gap-2">
            {/* implement#10 G4: the status is helper text beside the primary button, inside the footer row. */}
            {dataCheckAt > 0 && (
              <p data-data-progress="" className="whitespace-nowrap text-xs text-text-secondary">{dataCheckingText(dataCheckSeconds)}</p>
            )}
            {lastStep && !sourceAccessRefused && (
              <p data-access-progress="" aria-hidden={!checksBusy} className={`whitespace-nowrap text-xs tabular-nums text-text-secondary ${checksBusy ? '' : 'invisible'}`}>{accessCheckingText(checksBusy ? checkSeconds : 0)}</p>
            )}
            <SamplesCopyMessage tables={sourceTables} step={step} copies={preflight?.sample_copies} />
            {lastStep && (
              <p role="status" data-access-verdict={accessVerdict === 'pending' ? 'pending' : undefined} className="sr-only">
                {accessVerdict === 'pending' ? ACCESS_CHECKING : ''}
              </p>
            )}
            {mode === 'mvp' && stepId !== 'how' && !lastStep && sourceAccessRefused && (
              <SourceRefusal unread={appUnreadable} onCheck={checkAgain} />
            )}
            {mode === 'mvp' && !standard && stepIndex > 1 && !lastStep && !sourceAccessRefused && defaultsLine && (
              <p data-build-defaults="" className="text-xs text-text-secondary">{defaultsLine}</p>
            )}
            {mode === 'mvp' && !standard && stepIndex > 1 && !lastStep && !sourceAccessRefused && (
              <button type="button" data-build-now="" disabled={implementBlocked || steps.some((x) => stepErrors(x.id, spec, extras, mode).length > 0)} onClick={submit}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-db-red-fg border border-db-red/50 disabled:opacity-50">
                {BUILD_NOW_LABEL}
              </button>
            )}
            {stepId !== 'notebook' && !lastStep ? (
              <Button
                type="button"
                data-variant="primary"
                disabled={Boolean(checking)}
                onClick={goNext}>
                {checking ? <><Loader2 size={14} className="animate-spin" /> {checking}…</> : <>{nextIsSummary ? BACK_TO_SUMMARY : 'Next'} <ChevronRight size={14} /></>}
              </Button>
            ) : stepId === 'notebook' ? (
              <Button
                type="button"
                disabled={busy}
                onClick={generateNotebook}>
                {busy && <Loader2 size={14} className="animate-spin" />}
                {busy ? 'Starting…' : 'Generate notebook'}
              </Button>
            ) : sourceAccessRefused ? (
              <SourceRefusal unread={appUnreadable} busy={granting} onGrant={grantAppRead} onCheck={checkAgain} />
            ) : (
              <Button
                type="button"
                disabled={implementBlocked}
                className="min-w-52"
                onClick={submit}>
                {(busy || checksBusy || storagePending || !placeSettled || moneySeeding) && <Loader2 size={14} className="animate-spin" />}
                {busy ? 'Starting…' : !placeSettled ? 'Listing the Apps…' : checksBusy ? 'Checking access…' : storagePending ? `${LAKEBASE_BUILD_WAIT}…` : BUILD_IT_LABEL}
              </Button>
            )}
          </div>
        </div>
      </footer>
    </Overlay>
  );
}

const LEGEND = 'text-xs font-bold uppercase tracking-[0.18em] text-text-tertiary';
const ACCESS_SHORT = { user: 'each person sees only their own rows', sp: 'everyone sees the same rows' };

function SegmentButton({ on, disabled = false, onClick, option, children }) {
  return (
    <button data-variant="secondary"
      type="button"
      data-option={option}
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={`px-3 py-1 text-xs font-medium border-e border-border last:border-e-0 disabled:cursor-not-allowed ${on ? 'bg-primary-subtle text-db-red-fg' : 'bg-surface text-text-secondary hover:text-text-primary'}`}
    >
      {children}
    </button>
  );
}

function VibesPanel({ spec, built, live, isLive = true, next, blocks, onChange, onPrevious }) {
  const asked = String(spec.vibes ?? '').trim() !== '';
  const choices = built != null && asked ? vibePreviousChoices(live ?? built, next, Boolean(spec.outputs?.alert), isLive) : [];
  const skipped = vibesSkippedText(spec, blocks);
  const skippedAsks = skippedAsksText(spec);
  return (
    <section aria-label="Vibes" className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-text-primary">{VIBES_STEP_TITLE}</h3>
        <p className="text-xs text-text-secondary">{VIBES_STEP_NOTE}</p>
      </div>
      <div data-vibes="mvp">
        <VibesEditor id="mvp" label="MVP" value={spec.vibes ?? ''} onChange={onChange} autoFocus />
      </div>
      <VibePrevious built={built} choices={choices} value={spec.vibe_previous} onPick={onPrevious} />
      {skipped && <p data-vibes-skipped="" className="text-xs text-text-secondary">{skipped}</p>}
      {skippedAsks && <p role="note" data-vibes-skipped-asks="" className="text-xs text-warning-fg">{skippedAsks}</p>}
    </section>
  );
}

const APP_LIST_HEIGHT = 'h-32';
const PAGE_ICONS = { fix: ClipboardCheck, runs: Play, alerts: Bell, impact: BarChart3, genie: Sparkles };
const placeCard = (on) => `border rounded-lg p-3 space-y-2 ${on ? 'border-db-red/50 bg-db-red-50/40' : 'border-border'}`;

function AppNameField({ name, nameCheck, onName }) {
  return (
    <div className="space-y-1">
      <Field label="App name">
        <input dir="auto" className={inputCls} value={name} onChange={(e) => onName(e.target.value.toLowerCase())} />
      </Field>
      {name && !APP_NAME_RE.test(name) ? (
        <p className="text-xs text-error-fg">3-30 lowercase letters, digits and dashes, starting with a letter</p>
      ) : nameCheck?.ok === false ? (
        <p className="text-xs text-error-fg">
          {nameCheck.detail}.{' '}
          <button data-variant="secondary" data-draft-change="" type="button" className="text-db-red-fg underline" onClick={() => onName(nameCheck.suggested || nextAppName(name))}>Use {nameCheck.suggested || nextAppName(name)}</button>
        </p>
      ) : (
        <p className="text-xs text-text-tertiary">{nameCheck?.ok ? nameCheck.detail : 'Up to 30 lowercase letters, digits and dashes.'}</p>
      )}
    </div>
  );
}

function joinListText(targets, choices, open) {
  // busy-ok: the caller draws a spinning icon while targets is null
  if (targets === null) return 'Finding the Apps go/inspire built';
  if (!choices.length) return 'go/inspire has built none yet.';
  if (!open.length) return 'None can take a per-user use case.';
  return `${choices.length} App${choices.length === 1 ? '' : 's'} go/inspire built, the best fit first.`;
}

function JoinedWarehouse({ target, warehouses }) {
  if (!target?.warehouse_id) return null;
  return (
    <div data-app-warehouse="locked" className="ps-7 space-y-1">
      <Field label="SQL warehouse">
        <select className={inputCls} value={target.warehouse_id} disabled>
          <option value={target.warehouse_id}>{warehouseText(warehouses, target.warehouse_id)}</option>
        </select>
      </Field>
      <p className="text-xs text-text-tertiary">{joinedWarehouseText(target)}</p>
      <TechnicalDetails items={target.built_by?.use_case_id ? `Built by use case ${displayId(target.built_by.use_case_id)}` : ''} />
    </div>
  );
}

function scrollChosenIntoList(list) {
  const item = list?.querySelector('input[name="app-target"]:checked')?.closest('li');
  if (!item) return;
  const top = item.offsetTop;
  const bottom = top + item.offsetHeight;
  if (top < list.scrollTop) list.scrollTop = top;
  else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
}

function InsideInspireCard({ spec, on, lakebase, warehouses, warehousesError, onWarehousesRetry, warehouseCheck, onPick, onWarehouse, note = '', warehouseOpen = false, onWarehouseToggle }) {
  const missing = !String(spec.outputs.app_warehouse_id || '').trim();
  return (
    <div data-app-place="inspire" className={on ? placeCard(true) : 'border border-border rounded-lg px-3 py-2'}>
      <label className="flex min-h-14 items-center gap-2.5 cursor-pointer">
        <input type="radio" name="app-place" value={APP_INSIDE} className="mt-0.5" checked={on} onChange={onPick} />
        <span className="space-y-0.5">
          <span className="flex flex-wrap items-center gap-2">
            <AppWindow data-choice-icon="" size={14} className="shrink-0 text-db-red-fg" aria-hidden="true" />
            <span className="text-sm font-semibold text-text-primary">{APP_INSIDE_PLACEMENT.label}</span>
            <span className="text-xs text-text-tertiary">{APP_INSIDE_PLACEMENT.note}</span>
          </span>
          {on && <span data-placement-blurb="" className="block text-xs text-text-secondary">{APP_INSIDE_PLACEMENT.blurb}</span>}
        </span>
      </label>
      {on && (
        <div className="ps-7 space-y-1">
          {missing && <p data-inside-warehouse-missing="" className="text-xs text-error-fg">{INSIDE_WAREHOUSE_PROBLEM}</p>}
          <Advanced open={warehouseOpen || missing} onToggle={onWarehouseToggle} what={INSIDE_WAREHOUSE_TOGGLE} summary={warehouseLabel(warehouses, appWarehouseOf(spec)) || 'SQL warehouse not picked'}>
            <AppWarehouseField spec={spec} lakebase={lakebase} warehouses={warehouses} warehousesError={warehousesError} onWarehousesRetry={onWarehousesRetry} check={warehouseCheck}
              label={INSIDE_WAREHOUSE_LABEL} onWarehouse={onWarehouse} />
          </Advanced>
          {note && <p role="note" aria-label="What happens to the App it has now" data-inside-move-note="" className="text-xs text-warning-fg">{note}</p>}
        </div>
      )}
    </div>
  );
}

function AppPlacementStep({ spec, targets, targetsError, onTargetsRetry, heldApp, scope, warehouses, warehousesError, onWarehousesRetry, warehouseCheck, lakebase, nameCheck,
  moveNote = '', placeSet = '', onJoin, onNew, onName, onWarehouse, onKeep, warehouseOpen = false, onWarehouseToggle, best = null }) {
  const joined = joinsApp(spec) ? spec.outputs.merge.app : '';
  const inside = !joined && insideInspire(spec);
  const listing = targets === null && !targetsError;
  const fresh = !joined && !inside && placeSet !== '';
  const choices = targetsError ? [] : appPlacementChoices(spec, targets, scope);
  const open = choices.filter((c) => !c.block);
  const chosen = choices.find((c) => c.target.id === joined) || null;
  const placement = spec.outputs.app_placement;
  const memory = placementMemoryText(targets, scope.business);
  const name = spec.outputs.app_name || '';
  const listRef = useRef(null);
  useEffect(() => { scrollChosenIntoList(listRef.current); }, [joined, choices.length]);
  if (heldApp) {
    return (
      <section className="space-y-4" aria-label="App placement">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">Where does the App of this use case go?</h3>
          <p className="text-xs text-text-tertiary">
            {inside ? `This use case already has its App, ${heldApp}. Its page moves Inside go/inspire instead.`
              : `This use case already has its App, ${heldApp}, so Genie rebuilds it there.`}
          </p>
        </div>
        <div role="radiogroup" aria-label="Where the App goes" data-choice="app-place" className="space-y-3">
          <div data-app-place="held" className={placeCard(!inside)}>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input type="radio" name="app-place" value="held" className="mt-0.5" checked={!inside} onChange={onKeep} />
              <span className="space-y-0.5">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-text-primary"><Archive data-choice-icon="" size={14} className="shrink-0 text-db-red-fg" aria-hidden="true" />Keep it in {heldApp}</span>
                <Recommended best={best?.held} id="held" />
              </span>
            </label>
            {!inside && !joined && <div className="ps-7"><AppNameField name={name} nameCheck={nameCheck} onName={onName} /></div>}
            {!inside && joined && <JoinedWarehouse target={chosen?.target} warehouses={warehouses} />}
          </div>
          <InsideInspireCard spec={spec} on={inside} lakebase={lakebase} warehouses={warehouses} warehousesError={warehousesError} onWarehousesRetry={onWarehousesRetry}
            warehouseCheck={warehouseCheck} onPick={() => onNew(APP_INSIDE)} onWarehouse={onWarehouse} note={moveNote}
            warehouseOpen={warehouseOpen} onWarehouseToggle={onWarehouseToggle} />
        </div>
      </section>
    );
  }
  return (
    <section className="space-y-4" aria-label="App placement">
      <div>
        <h3 className="text-sm font-semibold text-text-primary">Where does the App of this use case go?</h3>
        <p className="text-xs text-text-tertiary">Add it to an App go/inspire built, or create a new one.{memory && ` ${memory}`}</p>
      </div>
      <div role="radiogroup" aria-label="Where the App goes" aria-busy={listing} data-choice="app-place" className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
        {(joined || choices.length > 0 || targets === null || targetsError) && <div data-app-place="join" className={placeCard(Boolean(joined))}>
          <label className="flex min-h-14 items-center gap-2.5 cursor-pointer">
            <input type="radio" name="app-place" value="join" className="mt-0.5" checked={Boolean(joined)} disabled={!joined && !open.length}
              onChange={() => onJoin(open[0].target)} />
            <span>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-text-primary"><Layers data-choice-icon="" size={14} className="shrink-0 text-db-red-fg" aria-hidden="true" />Add to an existing App</span>
              <span className="block text-xs text-text-secondary">
                {targets === null && !targetsError && <Loader2 size={14} className="inline animate-spin me-1" aria-hidden="true" />}
                {!targetsError && joinListText(targets, choices, open)}
              </span>
              {targetsError && <PlainMessage as="span" text={`go/inspire could not list the Apps it built: ${targetsError}`} after="Genie creates a new one."
                onRetry={onTargetsRetry} copy data-app-targets-error="" className="block text-xs text-text-secondary" />}
            </span>
          </label>
          {/* One decision per screen (REQ-001, REQ-265): the Apps list is the detail of the join card, shown once it is picked. When no App
              can be joined, the list is the only account of why each one does not fit, so it stays. */}
          {choices.length > 0 && (joined || !open.length) && !inside && (
            <ul ref={listRef} aria-label="Apps go/inspire built" data-app-list="" data-choice="app-target"
              className={`relative ms-7 space-y-1.5 overflow-y-auto rounded-md border border-border bg-surface px-2 py-1.5 ${APP_LIST_HEIGHT}`}>
              {choices.map((c) => (
                <li key={c.target.id} data-app-target={c.target.id}>
                  <label className={`flex items-start gap-2 ${c.block && joined !== c.target.id ? '' : 'cursor-pointer'}`}>
                    <input type="radio" name="app-target" value={c.target.id} className="mt-0.5" checked={joined === c.target.id}
                      disabled={Boolean(c.block) && joined !== c.target.id} onChange={() => onJoin(c.target)} />
                    <span className="space-y-0.5">
                      <span className="flex flex-wrap items-center gap-2">
                        <AppWindow data-choice-icon="" size={14} className="shrink-0 text-db-red-fg" aria-hidden="true" />
                        <span data-fit={c.fit} className="text-[12px] font-medium text-text-primary">{c.target.name}</span>
                        <Recommended best={best?.target} id={c.target.id} />
                      </span>
                      <span className="block text-xs text-text-secondary">Holds {mergeTargetText(c.target)} · {ACCESS_SHORT[c.target.access]}</span>
                      {c.reason && <span className="block text-xs text-text-secondary">{c.reason}</span>}
                      {c.block && <span className="block text-xs text-error-fg">{c.block}</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {chosen && !chosen.block && (
            <p role="note" aria-label="The App this use case joins" className="ps-7 text-xs text-text-secondary">{joinedAppText(chosen.target)}</p>
          )}
          {chosen && !chosen.block && <JoinedWarehouse target={chosen.target} warehouses={warehouses} />}
          {joined && !chosen && targets !== null && (
            <p className="ps-7 text-xs text-error-fg">{joined} is not one go/inspire built that you can open: pick another, or create a new App.</p>
          )}
        </div>}
        <div data-app-place="new" className={placeCard(fresh)}>
          <label className="flex min-h-14 items-center gap-2.5 cursor-pointer">
            <input type="radio" name="app-place" value="new" className="mt-0.5" checked={fresh}
              onChange={() => onNew(inside ? APP_PLACEMENT_DEFAULT : placement)} />
            <span className="space-y-0.5">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-text-primary"><PlusCircle data-choice-icon="" size={14} className="shrink-0 text-db-red-fg" aria-hidden="true" />Create a new App</span>
            </span>
          </label>
          {fresh && listing && (
            <p data-app-new-waiting="" className="ps-7 text-xs text-text-secondary">
              <Loader2 size={14} className="inline animate-spin me-1" aria-hidden="true" />
              A new App it is. go/inspire names it once it has listed the Apps it built, so the name never takes one of theirs.
            </p>
          )}
          {fresh && !listing && (
            <div className="ps-7 space-y-3">
              {/* implement#15 B5, #16 H3: icon cards; an option that cannot be used is not a card, its reason is helper text under them. */}
              {(() => {
                const blocks = APP_OWN_PLACEMENTS.map((p) => [p, newAppPlacementBlock(spec, targets, scope, p.id)]);
                return (
                  <>
                    <OptionCards label="How go/inspire organizes Apps" data-choice="app-policy" value={placement} onChange={onNew}
                      options={blocks.filter(([p, off]) => !off || placement === p.id).map(([p]) => ({ id: p.id, label: p.label, icon: POLICY_ICONS[p.id] || Settings2,
                        detail: <>{p.blurb}<span className="block"><Recommended best={best?.policy} id={p.id} /></span></> }))} />
                    {blocks.filter(([p, off]) => off && placement !== p.id).map(([p, off]) => (
                      <p key={p.id} data-placement-off={p.id} className="text-xs text-text-secondary">{p.label}: {off}</p>
                    ))}
                  </>
                );
              })()}
              <AppNameField name={name} nameCheck={nameCheck} onName={onName} />
            </div>
          )}
        </div>
        <InsideInspireCard spec={spec} on={inside} lakebase={lakebase} warehouses={warehouses} warehousesError={warehousesError} onWarehousesRetry={onWarehousesRetry}
          warehouseCheck={warehouseCheck} onPick={() => onNew(APP_INSIDE)} onWarehouse={onWarehouse}
          warehouseOpen={warehouseOpen} onWarehouseToggle={onWarehouseToggle} />
      </div>
    </section>
  );
}

function MergeChoice({ name, label, chosen, targets, targetsError, onTargetsRetry, onPick }) {
  const list = (targets && targets[name]) || [];
  const target = mergeTargetOf(targets, name, chosen);
  const open = list[0] || null;
  const optionText = (t) => `${t.name} · holds ${mergeTargetText(t)}`;
  return (
    <div className="ps-7 space-y-1.5" data-merge={name}>
      <div className="flex flex-wrap items-center gap-2">
        {(chosen || open) && (
          <div data-choice={`merge-${name}`} className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label={`Where Genie builds the ${label}`} className="inline-flex rounded-md border border-border overflow-hidden">
              <SegmentButton option="" on={!chosen} onClick={() => onPick(null)}>Create new</SegmentButton>
              <SegmentButton option="existing" on={Boolean(chosen)} onClick={() => { if (!chosen) onPick(open); }}>Add to an existing one</SegmentButton>
            </div>
          </div>
        )}
        {!chosen && targets === null && <span className="text-xs text-text-tertiary"><Loader2 size={14} className="inline animate-spin" /> Finding the ones go/inspire built</span>}
        {!chosen && targets !== null && !targetsError && !list.length && <span className="text-xs text-text-tertiary">Genie creates a new one, since go/inspire has built none yet</span>}
      </div>
      {targetsError && <PlainMessage text={`go/inspire could not list the ${label}s it built: ${targetsError}`} after="Genie creates a new one." onRetry={onTargetsRetry} copy className="text-xs text-text-tertiary" />}
      {chosen && (
        <>
          <select aria-label={`${label} to add this use case to`} className={inputCls} value={chosen} onChange={(e) => onPick(mergeTargetOf(targets, name, e.target.value))}>
            {!target && <option value={chosen}>{chosen}</option>}
            {list.map((t) => <option key={t.id} value={t.id}>{optionText(t)}</option>)}
          </select>
          {!target && targets !== null && <p className="text-xs text-error-fg">{chosen} is not one go/inspire built that you can open: pick another, or choose Create new.</p>}
        </>
      )}
    </div>
  );
}

function resultPartSetter(parts, onChange) {
  return (key, value) => onChange({ ...parts, [key]: value, ...(key === 'catalog' && value !== parts.catalog ? { schema: '' } : {}) });
}

function ResultPlaceFields({ parts, catalogs, catalogsCut = false, catalogsError, onCatalogsRetry, schemas, onSchemasRetry, onChange, onCreate = null }) {
  const set = resultPartSetter(parts, onChange);
  const schemaOptions = [...new Set([parts.schema, ...((schemas && schemas.names) || [])].filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const typeCatalog = Boolean(catalogsError);
  const typeSchema = typeCatalog || Boolean(schemas && schemas.error);
  return (
    <>
      <div className="space-y-2" aria-label="Result table catalog and schema" role="group">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Catalog">
            {typeCatalog ? (
              <input dir="auto" className={inputCls} value={parts.catalog} onChange={(e) => set('catalog', e.target.value.trim())} />
            ) : (
              <CatalogPicker id="implement-result-table" value={parts.catalog} onChange={(name) => set('catalog', name)} catalogs={catalogs || []}
                truncated={catalogsCut} loading={catalogs === null} className={inputCls} />
            )}
          </Field>
          <Field label="Schema">
            {typeSchema ? (
              <input dir="auto" className={inputCls} value={parts.schema} onChange={(e) => set('schema', e.target.value.trim())} />
            ) : (
              <>
              <select className={inputCls} value={parts.schema} disabled={!parts.catalog} onChange={(e) => set('schema', e.target.value)}>
                {!parts.schema && <option value="">{parts.catalog ? 'Pick a schema' : 'Pick a catalog first'}</option>}
                {schemaOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                {parts.catalog && !schemas && <option disabled value="__loading__">Loading schemas…</option>}
              </select>
              {parts.catalog && !schemas && <Loader2 size={14} className="ms-1.5 inline motion-safe:animate-spin" aria-hidden />}
              </>
            )}
          </Field>
          <Field label="Table name">
            <input dir="auto" className={inputCls} value={parts.table} onChange={(e) => set('table', e.target.value.trim())} />
          </Field>
        </div>
        {(catalogsError || (schemas && schemas.error)) && (
          <PlainMessage text={`go/inspire could not list the ${catalogsError ? 'catalogs' : 'schemas'}: ${catalogsError || schemas.error}`} after="Type the name instead."
            onRetry={catalogsError ? onCatalogsRetry : onSchemasRetry} copy data-place-list-error="" className="text-xs text-text-secondary" />
        )}
      </div>
      {onCreate && <NewPlace catalog={parts.catalog} onCreate={onCreate} />}
    </>
  );
}

function NewPlace({ catalog, onCreate }) {
  const [kind, setKind] = useState(catalog ? 'schema' : 'catalog');
  const [name, setName] = useState('');
  const [state, setState] = useState({ busy: false, error: '', done: '' });
  const want = kind === 'schema' && !catalog ? 'catalog' : kind;
  const problem = name.trim() ? placeNameProblem(name, want) : '';
  const create = async () => {
    setState({ busy: true, error: '', done: '' });
    try {
      await onCreate(want, name.trim());
      setState({ busy: false, error: '', done: `Created ${want === 'schema' ? `${catalog}.${name.trim()}` : name.trim()}.` });
      setName('');
    } catch (e) {
      setState({ busy: false, error: `go/inspire could not create it: ${e.message}`, done: '' });
    }
  };
  return (
    <div role="group" aria-label="New catalog or schema" data-new-place="" className="space-y-1">
      <div className="flex flex-wrap items-center gap-2 text-[12px] text-text-secondary">
        <span>New</span>
        <select aria-label="What to create" className={`${inputBase} w-auto py-1`} value={want} onChange={(e) => setKind(e.target.value)}>
          <option value="catalog">catalog</option>
          <option value="schema" disabled={!catalog}>{catalog ? `schema in ${catalog}` : 'schema (pick a catalog first)'}</option>
        </select>
        <input dir="auto" aria-label={`New ${want} name`} placeholder={`${want} name`} className={`${inputBase} w-48 py-1`} value={name}
          onChange={(e) => setName(e.target.value)} />
        <button data-variant="secondary" type="button" disabled={!name.trim() || Boolean(problem) || state.busy} onClick={create}
          className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1 text-xs font-semibold text-text-primary disabled:opacity-50">
          {state.busy && <Loader2 size={14} className="animate-spin" />}Create
        </button>
        <span className="text-xs text-text-tertiary">Needs {PLACE_RIGHTS[want]}.</span>
      </div>
      {problem && <p className="text-xs text-error-fg">{problem}</p>}
      {state.error && <PlainMessage text={state.error} role="alert" copy data-new-place-error="" className="text-xs text-error-fg" />}
      {state.done && <p role="status" className="text-xs text-success-fg">{state.done}</p>}
    </div>
  );
}

function ResultTableStep({ table, ownTable, inspireTable, place, note = '', outputCheck, onChange, best = null, blocks = {}, children = null }) {
  const named = { own: ownTable, inspire: inspireTable };
  return (
    <section className="space-y-1" aria-label="Where the result table lives">
      <div>
        <h3 className="text-sm font-semibold text-text-primary">Where should the result table live?</h3>
        <p className="text-xs text-text-tertiary">Genie writes this MVP&apos;s results to this table, and go/inspire writes nowhere else. Next checks live that you can create or write it.</p>
      </div>
      <div role="radiogroup" aria-label="Where the tables go" data-choice="result-table" className="flex flex-wrap gap-3">
        {RESULT_PLACES.filter((option) => !blocks[option.id] && (option.id === 'pick' || named[option.id])).map((option) => (
          <div key={option.id} data-option={option.id}>
            <label className="flex min-h-14 cursor-pointer items-center gap-x-2 rounded-lg border border-border bg-surface px-4 text-[12px] text-text-primary has-[:checked]:border-db-red has-[:checked]:bg-db-red-50/40">
              <input type="radio" name="result-place" value={option.id} checked={place === option.id}
                onChange={() => onChange(named[option.id] ? resultTableParts(named[option.id]) : { ...resultTableParts(table), schema: '' })} />
              <span data-choice-icon="" className="shrink-0 text-db-red-fg"><UcIcon kind={option.id === 'pick' ? 'table' : 'schema'} size={14} /></span>
              <span className="font-medium">{option.label}</span>
              <Recommended best={best} id={option.id} why={false} />
            </label>
          </div>
        ))}
      </div>
      {note ? (
        <div role="note" aria-label="Where the tables go note" data-place-note="" className="text-xs text-text-secondary"><PlainMessage text={note} /></div>
      ) : <BlockedReason block={blocks.own} id="own" />}
      {children}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
      <p className="text-xs text-text-secondary" role="group" aria-label="Result table" data-result-table={table}>
        Main table: <span className="font-mono text-[12px] text-text-primary break-all">{table || 'catalog.schema.table'}</span>
      </p>
      <p role="note" aria-label="Moving the result table" className="text-xs text-text-secondary">{RESULT_TABLE_MOVE_NOTE}</p>
      </div>
      {outputCheck && (
        <div className="text-xs space-y-0.5" aria-label="Result table check">
          <PlainMessage text={outputCheck.write?.detail} className={outputCheck.write?.ok ? 'text-success-fg' : 'text-error-fg'} />
          {outputCheck.write?.ok && <PlainMessage text={outputCheck.safety?.detail} className={outputCheck.safety?.ok ? 'text-success-fg' : 'text-error-fg'} />}
          {outputCheck.model && <PlainMessage text={outputCheck.model.detail} className={outputCheck.model.ok ? 'text-success-fg' : 'text-error-fg'} />}
          {outputCheck.write?.ok && outputCheck.safety?.ok && <PlainMessage text={`Sharing: ${outputCheck.grant?.detail || ''}`} className="text-text-tertiary" />}
        </div>
      )}
    </section>
  );
}

// REQ-432: the Value at stake questions, one decision at a time. The Build wizard and the Calculate dialog on a use case card both
// render this one component, so the two never ask different questions. `profile` is the table profile (money sample, columns).
// Runs once when it mounts: the value dialog's editor uses it to spend the link that opened the dialog in Edit.
function Spent({ onMount }) {
  useEffect(() => { onMount(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export function StakeQuestions({ spec, setSpec, moneyParts, moneyActive, setMoneyPart, profile = null, moneyApi = {}, kpiOptions = [], trackedKpi = null, best = {}, before = null }) {
  return (
  <ol aria-label="Money decisions" className="space-y-2">
    {moneyParts.map((p, i) => {
      // One decision on screen: the later decisions are not rendered until Next reaches them.
      if (i > moneyActive) return null;
      const open = i === moneyActive;
      const label = `${i + 1}. ${MONEY_PART_LABEL[p]}`;
      const nextPart = moneyParts[i + 1];
      return (
        <li key={p} data-money-current={open ? '' : undefined} className="block">
          <div data-money-part={p}>
            {!open && <FoldLine label={label} what={MONEY_PART_LABEL[p]} summary={MEASURE_IMPACT_PARTS.includes(p) ? impactPartSummary(spec, p) : moneySummaryOf(spec.money, p)} onOpen={() => setMoneyPart(i)} />}
            {open && <p className="border-t border-border pt-3 text-[13px] font-semibold text-text-primary">{label}</p>}
          </div>
          {open && (
            <div className="space-y-3 pt-2 pb-1">
              {p === 'kpi' ? (
                <KpiTargetSetting
                  spec={spec}
                  best={best.kpi}
                  options={kpiOptions}
                  tracked={trackedKpi}
                  before={before}
                  onPick={(name) => setSpec((prev) => withKpiTarget(prev, name))}
                />
              ) : p === 'holdout' ? (
                <div className="space-y-3">
                  <HoldoutSetting spec={spec} best={best.holdout} onEnabled={(on) => setSpec((prev) => withHoldout(prev, on))} />
                  <SettingRow label="Hold back" value={holdoutOf(spec).enabled ? `${holdoutPercentText(spec) || '10'}% of records` : 'off'} changeLabel="hold back share">
                    <HoldoutPercent spec={spec} onPercent={(text) => setSpec((prev) => withHoldoutPercent(prev, text))} />
                  </SettingRow>
                </div>
              ) : spec.money ? (
                <MoneyRuleEditor part={p} value={spec.money} sample={profile?.money_sample || null} table={profile?.table || ''} columns={profile?.money_columns || []} api={moneyApi} onChange={(money) => { setSpec((prev) => withMoneyRule(prev, money)); if (Boolean(money?.off) !== Boolean(spec.money?.off)) setMoneyPart(money?.off ? 0 : moneyPartsOf(money?.rule).indexOf('off')); }} />
              ) : (
                <BusyNote className="text-[12px] text-text-secondary" text="Reading this table to pre-fill the money rule" />
              )}
              <div className="flex items-center justify-between pt-1">
                {moneyActive > 0 ? <button data-variant="secondary" type="button" data-money-back="" onClick={() => setMoneyPart(moneyActive - 1)} className="text-xs text-text-secondary">Previous decision</button> : <span />}
                {nextPart && <button data-variant="secondary" type="button" data-money-next="" aria-label={`Next: ${MONEY_PART_LABEL[nextPart]}`} onClick={() => setMoneyPart(moneyActive + 1)} className="text-xs font-medium text-db-red-fg">Next</button>}
              </div>
            </div>
          )}
        </li>
      );
    })}
  </ol>
  );
}

function KpiTargetSetting({ spec, options, tracked, before, onPick, best = null }) {
  const value = kpiTargetOf(spec);
  const listed = options.find((o) => kpiKey(o.name) === kpiKey(value));
  const problem = kpiTargetProblems(spec, options)[0] || '';
  const changed = before != null && kpiKey(value) !== kpiKey(before);
  const shown = tracked ? trackedKpiText(tracked.record, tracked.impact) : options.length ? KPI_PICK_RULE : KPI_NONE_YET;
  return (
    <div role="group" aria-label="Target KPI" data-choice="kpi" className="space-y-1.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <span className="shrink-0 text-[12px] font-medium text-text-primary sm:w-20 sm:pt-2">Target KPI</span>
        <select aria-label="Target KPI" className={`${inputBase} w-full sm:w-56 shrink-0`} value={listed ? listed.name : value} onChange={(e) => onPick(e.target.value)}>
          <option value="">{KPI_INSPIRE_PICKS}</option>
          {options.map((o) => <option key={o.name} value={o.name}>{kpiOptionLabel(o)}</option>)}
          {value && !listed && <option value={value}>{value}</option>}
        </select>
        <p data-kpi-tracked="" className="text-xs text-text-secondary">{shown}</p>
      </div>
      <BestOf best={best} label={best?.id} />
      {changed && <p data-kpi-change="" className="text-xs text-text-primary">{KPI_CHANGE_NOTE}</p>}
      {problem && <p className="text-xs text-error-fg">{problem}</p>}
    </div>
  );
}

function HoldoutPercent({ spec, onPercent }) {
  if (!holdoutOf(spec).enabled) return null;
  return (
    <label className="flex flex-wrap items-center gap-2 text-[12px] text-text-secondary">
      Hold back
      <input
        type="number"
        inputMode="numeric"
        min={HOLDOUT_MIN_PERCENT}
        max={HOLDOUT_MAX_PERCENT}
        step="1"
        aria-label="Share of records held back, in percent"
        className={`${inputBase} w-20`}
        value={holdoutPercentText(spec)}
        onChange={(e) => onPercent(e.target.value)}
      />
      % of the records ({HOLDOUT_MIN_PERCENT} to {HOLDOUT_MAX_PERCENT}), picked at random and kept the same on every run
    </label>
  );
}

function HoldoutSetting({ spec, onEnabled, children = null, best = null }) {
  const { enabled } = holdoutOf(spec);
  const problem = holdoutProblems(spec)[0] || '';
  return (
    <fieldset className="space-y-2" aria-label="Measure impact">
      <legend className="text-sm font-semibold text-text-primary">Measure impact</legend>
      {children}
      <label data-choice="holdout" className="flex items-start gap-2.5 cursor-pointer pt-1">
        <input type="checkbox" value="true" className="mt-0.5" checked={enabled} onChange={(e) => onEnabled(e.target.checked)} />
        <span className="text-xs text-text-secondary">
          <span className="text-[12px] font-medium text-text-primary">{HOLDOUT_LABEL}</span>. {HOLDOUT_BLURB}
          <span className="block mt-1"><Recommended best={best} id /></span>
        </span>
      </label>
      {problem && <p className="ms-6 text-xs text-error-fg">{problem}</p>}
    </fieldset>
  );
}

function BuildWarehouseField({ value, warehouses, warehousesError, onWarehousesRetry, onChange }) {
  const id = String(value || '');
  const note = warehousesError ? '' : warehouseListNote(warehouses);
  const typed = Boolean(warehousesError) || (Array.isArray(warehouses) && !warehouses.length);
  const state = warehouseStateNote(warehouses, id);
  return (
    <div data-build-warehouse={typed ? 'typed' : 'pick'} className="space-y-1">
      {typed ? (
        <Field label="SQL warehouse id">
          <input dir="auto" className={inputCls} value={id} onChange={(e) => onChange(e.target.value.trim())} />
        </Field>
      ) : (
        <Field label="SQL warehouse">
          <select className={inputCls} value={id} disabled={warehouses === null} onChange={(e) => onChange(e.target.value)}>
            {!id && <option value="">Pick a SQL warehouse</option>}
            {warehouseOptions(warehouses, [id]).map((w) => (
              <option key={w.id} value={w.id}>{warehouseOptionText(warehouses, w)}</option>
            ))}
          </select>
        </Field>
      )}
      {note && <p data-build-warehouse-note="" className="text-xs text-warning-fg">{note}</p>}
      {warehousesError && <PlainMessage text={`go/inspire could not list the SQL warehouses: ${warehousesError}`} after="Type the warehouse id instead."
        securable="compute" onRetry={onWarehousesRetry} copy data-build-warehouse-error="" className="text-xs text-warning-fg" />}
      {!note && !warehousesError && state && <p data-build-warehouse-state="" className="text-xs text-text-tertiary">{state}</p>}
    </div>
  );
}

function AppWarehouseField({ spec, lakebase, warehouses, warehousesError, onWarehousesRetry, check, onWarehouse, label = '' }) {
  const build = String(spec.config.warehouse_id || '');
  const chosen = appWarehouseOf(spec);
  const listed = warehouses || [];
  const options = warehouseOptions(listed, [build, chosen]);
  return (
    <div data-app-warehouse="pick" className="space-y-0.5">
      <label className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span className="text-[12px] font-medium text-text-primary">{label || appWarehouseLabel(appBackendOf(spec, lakebase))}</span>
        <select className="max-w-[16rem] px-2 py-1 text-[12px] border border-border rounded-md bg-surface text-text-primary glow-focus"
          value={chosen} disabled={warehouses === null && !warehousesError}
          onChange={(e) => onWarehouse(e.target.value)}>
          {options.map((w) => (
            <option key={w.id} value={w.id}>{warehouseText(listed, w.id)}{w.id === build ? ' · used for the build' : ''}</option>
          ))}
        </select>
      </label>
      {warehousesError && <PlainMessage text={`go/inspire could not list the SQL warehouses: ${warehousesError}`} after={buildWarehouseNote(listed, build)}
        securable="compute" onRetry={onWarehousesRetry} copy data-app-warehouse-error="" className="text-xs text-text-tertiary" />}
      {chosen !== build && !warehousesError && <p className="text-xs text-text-tertiary">{buildWarehouseNote(listed, build)}</p>}
      {check && !check.ok && <p data-app-warehouse-check="" className="text-xs text-error-fg">{check.detail}</p>}
    </div>
  );
}

function AppAccessStep({ spec, policied = false, onAccess, best = {} }) {
  const access = spec.outputs.app_access;
  return (
    <section className="space-y-4" aria-label="App access">
      <fieldset data-choice="app-access" className="space-y-2">
        <legend className="text-sm font-semibold text-text-primary">{APP_ACCESS_QUESTION}</legend>
        <p className="text-xs text-text-tertiary">{policied ? APP_ACCESS_POLICY_WHY : APP_ACCESS_NOTE}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {APP_ACCESS_CHOICES.map((choice) => {
            const Icon = ACCESS_ICONS[choice.id];
            const checked = access === choice.id;
            return (
              <label
                key={choice.id}
                className={`flex items-start gap-2.5 border rounded-lg p-3 glow-focus cursor-pointer ${checked ? 'border-db-red bg-db-red-50' : 'border-border hover:border-border-strong'}`}
              >
                <input type="radio" name="app-access" value={choice.id} checked={checked} onChange={() => onAccess(choice.id)} className="mt-0.5" />
                <span className="space-y-1">
                  <span className="flex items-start gap-1.5 text-sm font-semibold text-text-primary"><Icon size={14} className="mt-0.5 shrink-0" aria-hidden="true" />{choice.label}</span>
                  <span className="block text-[12px] text-text-secondary">{choice.blurb}</span>
                  <Recommended best={best.access} id={choice.id} />
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}

// REQ-528: the step holds only the SQL warehouse; Inspire decides Lakebase or Delta and Review & build says which and why.
function AppStorageStep({ spec, lakebase, warehouses, warehousesError, onWarehousesRetry, warehouseCheck, onWarehouse }) {
  const inside = insideInspire(spec);
  const checking = lakebase === null && !inside && !spec.outputs.merge?.app;
  return (
    <section className="space-y-4" aria-label={APP_STORAGE_LABEL}>
      <div className="space-y-1.5 ps-3 border-s-2 border-border">
        {checking && <p className="text-xs text-text-tertiary" role="status">{LAKEBASE_CHECKING}…</p>}
        {inside ? (
          <p data-inside-warehouse="" className="text-xs text-text-secondary">
            Each viewer reads with {warehouseText(warehouses, appWarehouseOf(spec))}, picked on Where it lives.
          </p>
        ) : (
          <SettingRow label="SQL warehouse" value={warehouseLabel(warehouses, appWarehouseOf(spec)) || 'not picked'} changeLabel="App SQL warehouse" defaultOpen={warehouseCheck?.ok === false}>
            <AppWarehouseField spec={spec} lakebase={lakebase} warehouses={warehouses} warehousesError={warehousesError} onWarehousesRetry={onWarehousesRetry} check={warehouseCheck}
              onWarehouse={onWarehouse} />
          </SettingRow>
        )}
      </div>
    </section>
  );
}

const FRESH_ICONS = { off: Play, daily: CalendarClock, weekly: CalendarDays };
const THEME_ICONS = { light: Sun, dark: Moon };
const LOOK_GROUP_ICONS = { style: Sparkles, palette: Palette, layout: LayoutDashboard, charts: BarChart3 };
const LAYOUT_ICONS = { sidebar: PanelLeft, tabs: PanelTop, home: LayoutGrid };
const PALETTES_SHOWN = 5; // implement#8: the 5 most used palettes show as cards, a search finds the rest
const POLICY_ICONS = { domain: Layers, use_case: AppWindow, business: Building2 };
const FEATURE_ICONS = { modify: Pencil, decisions: ClipboardCheck, alerts: Bell };

// implement#2 A1, #3 B5, #16 H3: its own step with its own question; each option is an icon card (a multi pick, so role=checkbox)
// with the label bold and the blurb on its own line under it.
function AppFeaturesStep({ spec, onOption, best = {} }) {
  const access = spec.outputs.app_access;
  const options = spec.outputs.app_options;
  return (
    <section className="space-y-4" aria-label="App features">
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-text-primary">{FEATURES_QUESTION}</legend>
        <p className="text-xs text-text-secondary">Record decisions starts on; the others stay off unless you turn them on.</p>
        <div data-choice="app-options" data-choice-multi="" role="group" aria-label={FEATURES_QUESTION} className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
          {APP_OPTIONS.filter((o) => appOptionShown(spec, o.id)).map((o) => {
            const on = Boolean(options[o.id]);
            const Icon = FEATURE_ICONS[o.id] || Pencil;
            return (
              <div key={o.id} className="space-y-2">
                <button data-variant="secondary" type="button" role="checkbox" aria-checked={on} data-option-card={o.id} onClick={() => onOption(o.id, !on)}
                  className={`relative flex min-h-14 w-full flex-col items-start gap-1 rounded-lg border p-4 text-start transition-smooth glow-focus ${on ? 'border-db-red/40 bg-db-red-50' : 'border-border bg-surface hover:border-border-strong'}`}>
                  <Icon size={20} aria-hidden className="text-db-red-fg" />
                  <span className="block text-sm font-bold text-text-primary">{o.label}</span>
                  <span className="block text-xs text-text-secondary">{o.blurb}</span>
                  <Recommended best={best.option} id={o.id} />
                  {on && <Check size={16} aria-hidden data-option-check="" className="absolute end-3 top-3 text-db-red-fg" />}
                </button>
                {o.id === 'modify' && appOptionShown(spec, 'replace_edits') && (
                  <div role="radiogroup" aria-label={REPLACE_EDITS_QUESTION} data-choice="replace-edits" className="border-s-2 border-border ps-3 space-y-1">
                    <p className="text-[12px] font-medium text-text-primary">{REPLACE_EDITS_QUESTION}</p>
                    {REPLACE_EDITS_CHOICES.map((c) => (
                      <label key={String(c.id)} className="flex items-start gap-2 text-xs cursor-pointer">
                        <input type="radio" name="replace-edits" value={String(c.id)} className="mt-0.5" checked={Boolean(options.replace_edits) === c.id} onChange={() => onOption('replace_edits', c.id)} />
                        <span>
                          <span className="inline-flex items-center gap-1 font-medium text-text-primary"><Pencil data-choice-icon="" size={14} className="shrink-0 text-db-red-fg" aria-hidden="true" />{c.label}</span>
                          <span className="block text-text-secondary">{c.blurb}</span> <Recommended best={best.replace} id={c.id} />
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <details className="text-xs text-text-secondary">
          <summary className="cursor-pointer select-none font-medium">What every App offers</summary>
          <div className="mt-1 space-y-1">
            {access === 'user' && <p role="note" aria-label="Why some options are hidden">{PER_USER_REASON}</p>}
            <p role="note" aria-label="What every App offers"><span>{APP_REFRESH_NOTE}</span> <span>{APP_NO_DOWNLOADS}</span></p>
          </div>
        </details>
      </fieldset>
    </section>
  );
}

// REQ-001: the experience is its own panel of Where it lives, so it is never on screen beside the features checklist (D-EXP).
function AppExperienceStep({ spec, onOption }) {
  const options = spec.outputs.app_options;
  return (
    <section className="space-y-4" aria-label={APP_EXPERIENCE_QUESTION}>
      <div role="radiogroup" aria-label={APP_EXPERIENCE_QUESTION} data-choice="app-experience" className="space-y-1">
        <p className="text-[12px] font-medium text-text-primary">{APP_EXPERIENCE_QUESTION}</p>
        {APP_EXPERIENCE_CHOICES.map((c) => (
          <label key={c.id} className="flex items-start gap-2 text-xs cursor-pointer">
            <input type="radio" name="app-experience" value={c.id} className="mt-0.5" checked={(options.experience || experienceDefault(spec)) === c.id} onChange={() => onOption('experience', c.id)} />
            <span>
              <span className="inline-flex items-center gap-1 font-medium text-text-primary"><Zap data-choice-icon="" size={14} className="shrink-0 text-db-red-fg" aria-hidden="true" />{c.label}</span>
              <span className="block text-text-secondary">{c.blurb}</span>
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}

const BARS = [45, 70, 55, 90, 65, 80];

function PreviewBars({ hue = 0 }) {
  return BARS.map((h, i) => <span key={i} className="block flex-1 rounded-t-sm" style={{ height: `${h}%`, background: pv(`h${(hue + i) % 3}-line`) }} />);
}

function StylePreview({ style, palette, theme }) {
  const vars = paletteVars(palette, theme);
  if (!vars) return <span aria-hidden="true" className="block h-[68px] rounded-md bg-bg-subtle animate-pulse" />;
  const card = { background: pv('card'), border: `1px solid ${pv('line')}` };
  if (style === 'b') {
    return (
      <span aria-hidden="true" data-preview="style-b" className="flex h-[68px] flex-col gap-1 overflow-hidden rounded-md p-1.5" style={{ ...vars, background: pv('bg') }}>
        <span className="flex items-center justify-between rounded-md px-1.5 py-[3px]" style={{ background: pv('h0-bg'), border: `1px solid ${pv('line')}` }}>
          <span className="text-xs font-semibold leading-none" style={{ color: pv('h0-ink') }}>Aa</span>
          <span className="block h-[6px] w-5 rounded-full" style={{ border: `1px solid ${pv('line-strong')}`, background: pv('card') }} />
        </span>
        <span className="grid grid-cols-3 gap-1">
          {[0, 1, 2].map((i) => <span key={i} className="block h-[12px] rounded-sm" style={{ background: pv(`h${i}-bg`), border: `1px solid ${pv('line')}`, borderInlineStart: `3px solid ${pv(`h${i}-line`)}` }} />)}
        </span>
        <span className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md" style={card}>
          <span className="block h-[5px] shrink-0" style={{ background: pv('h0-bg'), borderBottom: `1px solid ${pv('line')}` }} />
          <span className="flex flex-1 items-end gap-[3px] px-1.5 pb-1"><PreviewBars /></span>
        </span>
      </span>
    );
  }
  if (style === 'c') {
    return (
      <span aria-hidden="true" data-preview="style-c" className="flex h-[68px] flex-col gap-1 overflow-hidden rounded-md p-1.5" style={{ ...vars, background: pv('card'), border: `1px solid ${pv('line')}` }}>
        <span className="text-[13px] font-semibold leading-none" style={{ color: pv('ink'), fontFamily: 'Georgia, "Times New Roman", serif' }}>Aa</span>
        <span className="grid grid-cols-3" style={{ borderTop: `1px solid ${pv('line')}`, borderBottom: `1px solid ${pv('line')}` }}>
          {[0, 1, 2].map((i) => (
            <span key={i} className="flex h-[12px] items-center px-1" style={i ? { borderInlineStart: `1px solid ${pv('line')}` } : undefined}>
              <span className="block h-[5px] w-3/5 rounded-sm" style={{ background: pv(`h${i}-ink`) }} />
            </span>
          ))}
        </span>
        <span className="flex min-h-0 flex-1 items-end gap-[3px] rounded-md px-1.5 pb-1 pt-1" style={{ background: pv('well') }}><PreviewBars /></span>
      </span>
    );
  }
  return (
    <span aria-hidden="true" data-preview="style-a" className="flex h-[68px] flex-col gap-1 overflow-hidden rounded-md p-1.5" style={{ ...vars, background: pv('bg') }}>
      <span className="text-xs font-semibold leading-none" style={{ color: pv('ink') }}>Aa</span>
      <span className="grid grid-cols-3 gap-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className="relative block h-[12px] overflow-hidden rounded-sm" style={{ ...card, boxShadow: '0 1px 2px color-mix(in srgb, black 4%, transparent)' }}>
            <span className="absolute start-1 top-[3px] block h-[3px] w-1/2 rounded-sm" style={{ background: pv('muted') }} />
            <span className="absolute bottom-0 start-1 end-1 block h-[2px] rounded-t-sm" style={{ background: pv(`h${i}-line`) }} />
          </span>
        ))}
      </span>
      <span className="flex min-h-0 flex-1 items-end gap-[3px] rounded-sm px-1.5 pb-1 pt-1" style={card}><PreviewBars /></span>
    </span>
  );
}

function LayoutPreview({ layout, palette, theme }) {
  const vars = paletteVars(palette, theme);
  if (!vars) return <span aria-hidden="true" className="block h-[52px] rounded-md bg-bg-subtle animate-pulse" />;
  const card = (i) => <span key={i} className="block min-h-0 flex-1 rounded-sm" style={{ background: pv('card'), border: `1px solid ${pv('line')}` }} />;
  const frame = { ...vars, background: pv('bg'), border: `1px solid ${pv('line')}` };
  if (layout === 'tabs') {
    return (
      <span aria-hidden="true" data-preview="layout-tabs" className="flex h-[52px] flex-col overflow-hidden rounded-md" style={frame}>
        <span className="flex items-end gap-1.5 px-1.5 pt-1.5" style={{ background: pv('card'), borderBottom: `1px solid ${pv('line')}` }}>
          {[0, 1, 2].map((i) => <span key={i} className="block h-[7px] w-5" style={{ borderBottom: `2px solid ${i ? 'transparent' : pv('brand')}` }}><span className="block h-[3px] w-full rounded-sm" style={{ background: i ? pv('faint') : pv('ink') }} /></span>)}
        </span>
        <span className="flex flex-1 gap-1 p-1.5">{[0, 1].map(card)}</span>
      </span>
    );
  }
  if (layout === 'home') {
    return (
      <span aria-hidden="true" data-preview="layout-home" className="flex h-[52px] flex-col gap-1 overflow-hidden rounded-md p-1.5" style={frame}>
        <span className="block h-[4px] w-1/3 rounded-sm" style={{ background: pv('ink') }} />
        <span className="grid flex-1 grid-cols-3 gap-1">
          {[0, 1, 2].map((i) => <span key={i} className="block rounded-sm" style={{ background: pv('card'), border: `1px solid ${pv('line')}`, borderTop: `2px solid ${pv(`h${i}-line`)}` }} />)}
        </span>
      </span>
    );
  }
  return (
    <span aria-hidden="true" data-preview="layout-sidebar" className="flex h-[52px] overflow-hidden rounded-md" style={frame}>
      <span className="flex w-[30%] flex-col gap-1 p-1.5" style={{ background: pv('panel'), borderInlineEnd: `1px solid ${pv('line')}` }}>
        {[0, 1, 2].map((i) => <span key={i} className="block h-[5px] rounded-sm" style={i ? { background: pv('line-strong') } : { background: pv('brand-wash'), borderInlineStart: `2px solid ${pv('brand')}` }} />)}
      </span>
      <span className="flex flex-1 flex-col gap-1 p-1.5">
        <span className="block h-[4px] w-1/2 rounded-sm" style={{ background: pv('ink') }} />
        <span className="flex flex-1 gap-1">{[0, 1].map(card)}</span>
      </span>
    </span>
  );
}

// REQ-593 C2: the plain reason with the Request Access button for the tables the App cannot read.
function SourceRefusal({ unread, busy, onGrant, onCheck }) {
  return (
    <div className="flex flex-col items-end gap-1">
      <p data-source-refused="" className="text-xs text-warning-fg">{SOURCE_REFUSED_REASON}</p>
      {onGrant && unread?.can_grant && <button data-variant="secondary" type="button" disabled={busy} onClick={onGrant} className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-primary-solid disabled:opacity-70">{busy ? 'Granting with your sign-in' : APP_READ_ACTION}</button>}
      {onCheck && <button data-variant="secondary" type="button" data-source-check="" onClick={onCheck} className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold text-db-red-fg border border-db-red/50">{APP_READS_CHECK}</button>}
      {sourceRequestObjects(unread).length > 0 && <RequestAccessBar objects={sourceRequestObjects(unread)} onSent={() => {}} />}
    </div>
  );
}

function LookCard({ name, value, checked, onChange, label, best = null, blurb = '', icon: Icon = null, children }) {
  return (
    <label className={`block border rounded-lg p-2 space-y-1.5 glow-focus cursor-pointer ${checked ? 'border-db-red bg-db-red-50' : 'border-border hover:border-border-strong'}`}>
      {children}
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <input type="radio" name={name} value={value} checked={checked} onChange={onChange} />
        {Icon && <Icon size={16} aria-hidden data-layout-icon="" className="text-db-red-fg" />}
        <span className="text-[12px] font-semibold text-text-primary">{label}</span>
        <Recommended best={best} id={value} why={false} />
      </span>
      {(blurb || (isBest(best, value) && best.reason)) && (
        <span className="block text-xs leading-snug text-text-secondary">{[blurb, isBest(best, value) ? best.reason : ''].filter(Boolean).join(' ')}</span>
      )}
    </label>
  );
}

function AppPagesStep({ spec, look, onPage, view: lookView, onView, open = false, onToggle = null }) {
  const pages = appPagesOf(spec);
  const onPages = pages.filter((p) => p.on).map((p) => p.label);
  const pageId = lookView.page;
  const shownPage = pages.some((p) => p.id === pageId && p.on) ? pageId : 'fix';
  const setPageId = (next) => onView({ ...lookView, page: next });
  const pickable = Array.isArray(look?.chart_kinds) && Array.isArray(look?.screens);
  const perUserAlerts = pages.find((p) => p.id === 'alerts')?.off;
  return (
    <section className="space-y-2" aria-label="App pages">
      <Advanced open={open} onToggle={onToggle} what="App pages" summary={`${onPages.length} pages on: ${onPages.join(', ')}`}>
        <fieldset className="space-y-2">
          <legend className={LEGEND}>Pages</legend>
          <p className="text-xs text-text-secondary">{APP_PAGES_NOTE} Pick a page to see it in the App look sample.</p>
          <div role="group" aria-label="Pages of the App" className="grid grid-cols-5 gap-2">
            {pages.map((p) => {
              const locked = Boolean(p.off) || (!pickable && !p.option);
              return (
                <div key={p.id} data-app-page={p.id} className={`rounded-lg border p-2 ${shownPage === p.id ? 'border-db-red bg-db-red-50' : 'border-border'}`}>
                  <button data-variant="secondary" type="button" aria-pressed={shownPage === p.id} disabled={!p.on} onClick={() => setPageId(p.id)}
                    className="flex min-h-14 w-full items-center gap-1.5 text-start text-[12px] font-semibold text-text-primary disabled:text-text-tertiary glow-focus">
                    {(() => { const Icon = PAGE_ICONS[p.id] || AppWindow; return <Icon size={16} aria-hidden data-choice-icon="" className="shrink-0 text-db-red-fg" />; })()}
                    {p.label}
                  </button>
                  {p.fixed ? <p className="mt-1 text-xs text-text-tertiary">{APP_ALWAYS_ON}</p> : (
                    <label className={`mt-1 flex items-center gap-1.5 text-xs text-text-secondary ${locked ? '' : 'cursor-pointer'}`}>
                      <input type="checkbox" role="switch" checked={p.on} disabled={locked} aria-label={`${p.label} page`}
                        onChange={(e) => onPage(p.id, e.target.checked)} />
                      {p.on ? 'On' : 'Off'}
                    </label>
                  )}
                </div>
              );
            })}
          </div>
          <p data-page-blurb="" className="text-xs leading-snug text-text-secondary">{pages.find((p) => p.id === shownPage).blurb}</p>
          {perUserAlerts && <p className="text-xs leading-snug text-text-tertiary">Alerts are off: {PER_USER_REASON}</p>}
        </fieldset>
      </Advanced>
    </section>
  );
}

function AppLookStep({ spec, look, lookError, onLookRetry, palette, title, stake, dates = null, onLook, onChart, onInspireCharts, best = {}, view: lookView, onView }) {
  const chosen = spec.outputs.app_look;
  const [paletteQuery, setPaletteQuery] = useState('');
  const palettes = look?.palette_colors || [];
  const tab = lookView.tab;
  const setTab = (next) => onView({ ...lookView, tab: next });
  const pageId = lookView.page;
  const pages = appPagesOf(spec);
  const shownPage = pages.some((p) => p.id === pageId && p.on) ? pageId : 'fix';
  const charts = appChartsOf(spec, look, dates);
  const picked = appChartsPicked(spec);
  const pickable = Array.isArray(look?.chart_kinds) && Array.isArray(look?.screens);
  const view = tab === 'charts' ? 'charts' : shownPage;
  const named = (list, id) => list.find((x) => x.id === id)?.label || id;
  const viewLabel = view === 'charts' ? 'Charts' : named(pages, view);
  const sampleLabel = `Sample App page: ${viewLabel}, in ${lookText(chosen)}`;
  const panel = (id) => tabPanel('app-look', id, tab);
  return (
    <section className="space-y-1" aria-label="App look">
      <div>
        <h3 className="text-sm font-semibold text-text-primary">How should the App look?</h3>
        <p className="text-xs text-text-tertiary">Each preview draws with the palette and the mode you pick.</p>
        {lookError && <PlainMessage text={`go/inspire could not read the App looks from its agent notebook: ${lookError}`} onRetry={onLookRetry} copy data-look-error="" className="text-xs text-error-fg" />}
      </div>
      <div data-choice="app-look-groups" className="space-y-1">
      <div role="tablist" aria-label="App look sections" onKeyDown={tabKeys(APP_LOOK_TABS, tab, setTab)} className="grid grid-cols-4 gap-3">
        {APP_LOOK_TABS.map((t) => {
          const Icon = LOOK_GROUP_ICONS[t.id];
          const pick = { style: chosen.style.toUpperCase(), palette: `${lookLabel('palette', chosen.palette)}, ${lookLabel('theme', chosen.theme)}`, layout: `${lookLabel('layout', chosen.layout)} layout`, charts: picked ? 'Your pick' : 'Suggested' }[t.id];
          return (
            <button data-variant="secondary" key={t.id} type="button" role="tab" id={`app-look-tab-${t.id}`} data-tab={t.id} aria-label={t.label} aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1} aria-controls={`app-look-panel-${t.id}`}
              onClick={() => setTab(t.id)} className={`flex min-h-10 flex-wrap items-center gap-x-2 rounded-lg border px-3 py-2 text-start transition-smooth glow-focus ${tab === t.id ? 'border-db-red/40 bg-db-red-50' : 'border-border bg-surface hover:border-border-strong'}`}>
              <span className="flex items-center gap-1.5 text-sm font-bold text-text-primary"><Icon data-choice-icon="" size={16} aria-hidden="true" className="shrink-0 text-db-red-fg" />{t.label}</span>
              <span data-group-pick="" className="text-xs text-text-secondary">{pick}</span>
            </button>
          );
        })}
      </div>
      <div {...panel('style')}>
        <fieldset className="space-y-2">
          <legend className={LEGEND}>Style</legend>
          <div data-choice="app-style" className="grid grid-cols-3 gap-3 pt-1">
            {APP_STYLES.map((s) => (
              <LookCard key={s.id} name="app-style" value={s.id} checked={chosen.style === s.id} onChange={() => onLook('style', s.id)}
                label={s.label} blurb={s.blurb}>
                <StylePreview style={s.id} palette={palette} theme={chosen.theme} />
              </LookCard>
            ))}
          </div>
          <p className="text-xs text-text-secondary">{LAKEVIEW_STYLE_NOTE}</p>
        </fieldset>
      </div>
      <div {...panel('palette')}>
        <div className="grid grid-cols-[1fr_auto] items-start gap-5">
          <fieldset data-choice="app-palette" className="space-y-2">
            <legend className={LEGEND}>Palette</legend>
            {(() => {
              const all = (palettes.length ? palettes : (look?.palettes || [])).map((p) => (typeof p === 'string' ? { id: p } : p));
              const q = paletteQuery.trim().toLowerCase();
              const shown = q ? all.filter((p) => `${p.id} ${lookLabel('palette', p.id)}`.toLowerCase().includes(q))
                : all.filter((p, i) => i < PALETTES_SHOWN || p.id === chosen.palette);
              return (
                <>
                  <OptionCards label="Palette" columns={PALETTES_SHOWN} className="pt-1" value={chosen.palette} onChange={(id) => onLook('palette', id)}
                    options={shown.map((p) => {
                      const colors = p[chosen.theme === 'dark' ? 'dark' : 'light'];
                      return { id: p.id, label: lookLabel('palette', p.id), icon: Palette,
                        detail: (
                          <span aria-hidden="true" data-swatch={p.id} className="flex h-6 gap-px overflow-hidden rounded p-[3px]"
                            style={colors ? { background: colors.base.bg, border: `1px solid ${colors.base['line-strong'] || colors.base.line}` } : undefined}>
                            {colors && Object.values(colors.hues).map((hue, i) => <span key={i} className="block flex-1 rounded-sm" style={{ background: hue.line }} />)}
                          </span>
                        ) };
                    })} />
                  {all.length > PALETTES_SHOWN && (
                    <label className="relative block">
                      <Search size={14} aria-hidden className="pointer-events-none absolute start-2 top-1/2 -translate-y-1/2 text-text-tertiary" />
                      <input type="search" dir="auto" aria-label="Search palettes" placeholder="Search all palettes" value={paletteQuery} onChange={(e) => setPaletteQuery(e.target.value)}
                        className="w-full rounded-md border border-border bg-surface py-1.5 ps-7 pe-2 text-xs" />
                    </label>
                  )}
                  {!shown.length && q && <p className="text-xs text-text-secondary">No palette matches.</p>}
                </>
              );
            })()}
            {!look && !lookError && <div className="grid grid-cols-5 gap-3">{Array.from({ length: PALETTES_SHOWN }, (_, i) => <span key={i} aria-hidden="true" className="block h-[88px] rounded-lg bg-bg-subtle animate-pulse" />)}</div>}
          </fieldset>
          <fieldset data-choice="app-theme" className="space-y-2">
            <legend className={LEGEND}>Mode</legend>
            <OptionCards label="Light or dark" columns={2} className="mt-1" value={chosen.theme} onChange={(id) => onLook('theme', id)}
              options={APP_THEMES.map((t) => ({ id: t.id, label: t.label, icon: THEME_ICONS[t.id] }))} />
          </fieldset>
        </div>
      </div>
      <div {...panel('layout')}>
        <fieldset className="space-y-2">
          <legend className={LEGEND}>Layout</legend>
          <div data-choice="app-layout" className="grid grid-cols-3 gap-3 pt-1">
            {APP_LAYOUTS.map((l) => (
              <LookCard key={l.id} name="app-layout" value={l.id} checked={chosen.layout === l.id} onChange={() => onLook('layout', l.id)} label={l.label} best={best.layout} blurb={l.blurb} icon={LAYOUT_ICONS[l.id]}>
                <LayoutPreview layout={l.id} palette={palette} theme={chosen.theme} />
              </LookCard>
            ))}
          </div>
        </fieldset>
      </div>
      <div {...panel('charts')}>
        <fieldset className="space-y-2">
          <legend className={LEGEND}>Kinds of chart</legend>
          <p className="text-xs text-text-secondary">{APP_CHARTS_NOTE}</p>
          <div className="grid grid-cols-5 gap-2">
            {APP_CHART_KINDS.map((k) => {
              const on = charts.includes(k.id);
              const locked = !pickable || (on && charts.length <= APP_CHARTS_MIN) || (k.id === 'trend' && dates === false);
              return (
                <label key={k.id} data-chart-kind={k.id} className={`block rounded-lg border p-2 ${on ? 'border-db-red bg-db-red-50' : 'border-border'} ${locked ? '' : 'cursor-pointer hover:border-border-strong'}`}>
                  <span className="flex items-start gap-1.5">
                    <input type="checkbox" className="mt-0.5" checked={on} disabled={locked} aria-describedby="app-charts-min"
                      onChange={(e) => onChart(k.id, e.target.checked)} />
                    <span className="min-w-0">
                      <span className="block text-[12px] font-semibold text-text-primary">{k.label}</span>
                      <span className="block text-xs leading-snug text-text-secondary">{k.blurb}</span>
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {dates === false && <p data-chart-trend-off="" className="text-xs text-text-secondary">{APP_TREND_NO_DATE}</p>}
          <div className="flex items-center gap-3">
            <p id="app-charts-min" className="text-xs text-text-tertiary">{picked ? APP_CHARTS_MIN_NOTE : appChartPickText(look, dates)}</p>
            {picked && <button data-variant="secondary" data-draft-change="" type="button" className="text-xs font-medium text-db-red-fg glow-focus" onClick={onInspireCharts}>{APP_CHARTS_RESET}</button>}
          </div>
        </fieldset>
      </div>
      </div>
      <AppSample palette={palette} look={chosen} appName={spec.outputs.app_name || 'Your App'} title={title}
        view={view} shared={spec.outputs.app_access !== 'user'} label={sampleLabel} charts={charts} impact={appScreensOf(spec).impact} stake={stake} />
      <p className="text-xs text-text-tertiary">{APP_SAMPLE_NOTE}</p>
    </section>
  );
}

function SourceTableBlocks({ tables, spec, setSpec }) {
  return (
    <section className="space-y-3" aria-label="Table filters">
      {tables.map((table) => {
        const reads = columnsReadOf(spec, table);
        return (
          <div key={table} data-source-table={table} className="border border-border rounded-lg p-3 space-y-3">
            <p className="text-[12px] font-semibold text-text-primary">{table}</p>
            <p data-table-columns="" className="text-xs text-text-secondary">
              Columns go/inspire reads: {reads.length ? reads.join(', ') : 'go/inspire\'s choice, from the use case\'s Databricks AI instruction'}
            </p>
            <p data-table-row-filters="" className="text-xs text-text-secondary">
              Row filters: {(spec.data.filters || []).filter((f) => f.table === table).map(rowFilterText).join('; ') || 'none, every row is read'}
            </p>
          </div>
        );
      })}
      {filterTablesOutside(spec.data.filters, tables).map((table) => (
        <div key={table} data-filters-outside={table} className="border border-border rounded-lg p-3 flex items-center justify-between gap-3">
          <p className="text-xs text-text-secondary">Row filters on {table}, which is no longer a source table.</p>
          <button data-variant="secondary" type="button" data-draft-change="" className="text-xs text-db-red-fg shrink-0" onClick={() => setSpec((prev) => withoutTableFilters(prev, table))}>
            Remove these filters
          </button>
        </div>
      ))}
    </section>
  );
}

function UseCaseFields({ spec, patch, onOwner }) {
  return (
    <>
      <Field label="Goal sentence">
        <textarea dir="auto" data-use-case-field="goal" className={inputCls} rows={3} value={spec.use_case.goal} onChange={(e) => patch('use_case.goal', e.target.value)} />
      </Field>
      <Field label="Decision owner">
        <input dir="auto" data-use-case-field="owner" className={inputCls} value={spec.use_case.decision_owner} onChange={(e) => onOwner(e.target.value)} />
      </Field>
    </>
  );
}

function UseCaseDrawer({ title, ucRow, spec, patch, onOwner, onClose }) {
  const facts = [
    ['Who it helps', ucRow.beneficiary || ucRow.Beneficiary],
    ['Sponsor', ucRow.sponsor || ucRow.Sponsor],
    ['Business value', placeholderWords(ucRow.business_value || ucRow['Business Value'])],
  ].filter(([, val]) => val);
  const statement = ucRow.statement || ucRow.Statement;
  return (
    <DrawerShell label={`Use case details: ${title}`} closeLabel="Dismiss details" closeButtonLabel="Close details" onClose={onClose} data-use-case-drawer=""
      title={(
        <div className="min-w-0 space-y-1">
          <h2 className="text-base font-semibold text-text-primary break-words">{title}</h2>
          {statement && <p className="text-[12px] text-text-secondary">{placeholderWords(statement)}</p>}
        </div>
      )}>
      <div className="space-y-4">
        {facts.length > 0 && (
          <dl className="space-y-1 text-[12px]">
            {facts.map(([label, val]) => (
              <div key={label} className="flex min-w-0 gap-1.5">
                <dt className="shrink-0 font-semibold text-text-tertiary">{label}:</dt>
                <dd className="text-text-secondary">{val}</dd>
              </div>
            ))}
          </dl>
        )}
        <UseCaseFields spec={spec} patch={patch} onOwner={onOwner} />
        {[0, 1, 2].map((i) => (
          <Field key={i} label={i === 0 ? 'Success measures' : `Measure ${i + 1} (optional)`}>
            <input dir="auto"
              className={inputCls}
              value={spec.use_case.success_measures[i] || ''}
              onChange={(e) => {
                const next = [...spec.use_case.success_measures];
                next[i] = e.target.value;
                patch('use_case.success_measures', next.filter((m, idx) => m || idx < i));
              }}
            />
          </Field>
        ))}
      </div>
    </DrawerShell>
  );
}

// The step bar shows only once the real spec and scope are known (stepsReady), so its count never changes after it first shows.
function Overlay({ title, uc, steps, stepsReady = true, step, part = null, reach = [], done = [], onGo = null, onDetails = null, onClose, onTouch = undefined, children }) {
  const row = uc ? catalogRow(uc, 0) : null;
  const facts = row ? [['Domain', row.domain], ['Subdomain', row.subdomain], ['Technique', row.technique]].filter(([, v]) => v) : [];
  return (
    <ModalDialog onClose={onClose} widthClass="h-[min(820px,92vh)] max-w-[min(1280px,94vw)]" bare
      overlayAttrs={{ 'data-implement-overlay': '' }}
      dialogAttrs={{ 'aria-labelledby': undefined, 'aria-label': title ? `${START_MVP_LABEL}: ${title}` : START_MVP_LABEL, onChangeCapture: onTouch, onClickCapture: onTouch }}
      header={(
<header className="shrink-0 px-6 pt-4 pb-3 border-b border-border space-y-3" data-wizard-header="">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-db-red-fg">{START_MVP_LABEL}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className="text-lg font-semibold leading-snug text-text-primary break-words">{title}</h2>
                  {onDetails && (
                    <button data-variant="secondary" type="button" data-use-case-details-open="" onClick={onDetails} className="inline-flex min-h-6 items-center text-[12px] font-medium text-db-red-fg hover:underline glow-focus">{USE_CASE_DETAILS_LABEL}</button>
                  )}
                  {facts.length > 0 && (
                    <ul aria-label="About this use case" className="flex flex-wrap gap-1.5">
                      {facts.map(([label, value], i) => (
                        <li key={`${i}-${label}`} className="rounded-full border border-border bg-bg-subtle px-2 py-0.5 text-xs text-text-secondary">
                          <span className="text-text-tertiary">{label}</span> <span className="font-medium text-text-primary">{value}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <button data-variant="secondary" type="button" onClick={onClose} className="inline-flex size-6 shrink-0 items-center justify-center text-text-tertiary hover:text-text-primary" aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            {stepsReady ? <WizardStepper index={step} items={steps.map((item, i) => {
              const label = <>{done[i] && <Check size={14} className="text-success-fg" aria-hidden="true" />}{i + 1}. {item.label}</>;
              return { key: item.id, content: onGo && i !== step && reach[i] ? (
                <button data-variant="secondary" type="button" data-step-go={item.id} onClick={() => onGo(item.id)} className="inline-flex items-center gap-1 px-1 py-1 rounded-full hover:underline glow-focus">{label}</button>
              ) : (
                <span className="inline-flex items-center gap-1 px-1 py-1" aria-disabled={i === step ? undefined : 'true'}>{label}</span>
              ) };
            })} /> : <p data-step-bar-loading="" className="flex items-center gap-1 py-1 text-xs text-text-tertiary"><Loader2 size={14} className="animate-spin" aria-hidden="true" /> Loading the steps…</p>}
            {stepsReady && part && <p data-step-part="" className="shrink-0 text-xs text-text-secondary">Step {step + 1} of {steps.length}</p>}
            </div>
            {stepsReady && <span className="sr-only">Step {step + 1} of {steps.length}</span>}
          </>
          </header>
      )}>
      {children}
    </ModalDialog>
  );
}
