import { useState, useEffect, useCallback, useRef, useMemo, Fragment, startTransition } from 'react';
import { noteRunCurrencies, runCurrencyOf } from '../lib/runCurrency';
import {
  Loader2,
  AlertCircle,
  Search,
  ChevronRight,
  FileText,
  BarChart3,
  Target,
  Filter,
  Download,
  Database,
  Server,
  RefreshCw,
  Heart,
  Calendar,
  Layers,
  CheckCircle2,
  Copy,
  Check,
  FolderOpen,
  Eye,
  EyeOff,
  ExternalLink,
  Users,
  Crown,
  Wrench,
  LayoutGrid,
  Sparkles,
  Compass,
  Flag,
  Star,
  ShieldAlert,
  Boxes,
  XCircle,
  Archive,
  AlertTriangle,
  Lightbulb,
  TrendingUp,
} from 'lucide-react';
import GlassCard from '../components/GlassCard';
import BusyNote from '../components/BusyNote';
import DomainSunburst from '../components/DomainSunburst';
import DomainIcon from '../components/DomainIcon';
import PriorityHeatmap from '../components/PriorityHeatmap';
import { tiersOfUseCases } from '../lib/docgen/designs/ucCharts.js';
import { TIERS } from '../../../shared/useCaseTier.mjs';
import { SkeletonCard, SkeletonStats } from '../components/SkeletonLoader';
import { DataAccessBadge, InsightsGrid, SidebarFilterPanel } from '../components/ResultsInsights';
import { usePortfolio } from '../components/PortfolioCards';
import UseCaseCard from '../components/UseCaseCard';
import HelpMeChoose from '../components/HelpMeChoose';
import Button from '../components/ui/Button';
import UseCaseRow, { LightRows, ROW_GRID, ROW_CHUNK, ROW_STEP, rowPropsSame } from '../components/results/UseCaseRow';
import ReviewReader from '../components/results/ReviewReader';
import { AllRunsValuePanel, RunValueLine, RunValuePanel } from '../components/ValueTotalsPanel';
import { consultantCounts } from '../lib/consultantSaved';
import { appBaseUrl } from '../lib/brand';
import { valueQuery } from '../lib/valueLedger';
import { STATUS_LABELS } from '../lib/valueLabels';
import { useValueRead } from '../lib/useValueLedger';
import LatestRunBadge from '../components/LatestRunBadge';
import { executiveSummaryOf, runBusiness, runDate, runFigureParts, compareNullsLast, docsMadeCompare, sortedNullsLast, sortedColumn, runFiguresOf, runsNewestFirst, latestRunId } from '../lib/reviewFigures';
import { pollEvery } from '../lib/visiblePoll';
import {
  NOT_ALIGNED_FILTER,
  compareBestOfBestFirst,
  knownPriorities,
  kpiFilterOptions,
  KPI_FROM_STRATEGY,
  latestFeedbackMap,
  matchesKpiFilter,
  matchesStrategyFilter,
  priorityMatches,
  strategyContext,
  strategyFilterOptions,
  strategyLevelFilters,
  STRATEGY_NOT_TIED,
} from '../lib/v130UseCase';
import {
  FAVORITES_STORAGE_KEY,
  beneficiaryFromUc,
  cardTitlesOfUseCase,
  computeHighPriorityCount,
  isHighPriority,
  displayCleanText,
  expandWorkspaceListCandidates,
  inspireScoreFromUc,
  loadFavoritesMap,
  favoriteCount,
  favoriteKeyOf,
  fieldOf,
  hasGenieInstruction,
  sponsorFromUc,
  trackingIdOf,
  linkedUseCase,
  compareMeetsQualityBarFirst,
  qualityBarFilterMatches,
  nameOfUseCase,
} from '../lib/useCaseFields';
import { runOutcomeOf } from '../lib/runOutcome';
import { runCountsOf, matchWaiting } from '../lib/runCounts';
import { readMatch } from '../lib/matchClient';
import { liveCountText } from '../lib/liveUseCases';
import { saveBlob } from '../lib/download';
import { EXCEL_OLD_FORMAT, EXCEL_UNREADABLE, csvPreview, fileExtension, fileProblemText, sheetPreview, textPreview, visibleArtifactFiles } from '../lib/artifactFiles';
import FilePreview from '../components/FilePreview';
import GenerateDocsDialog from '../components/GenerateDocsDialog';
import { docLanguageOf, docValuesOf } from '../lib/docgen/docValues';
import { buildDocModel } from '../lib/docgen/docModel';
import { execSummaryParas } from '../lib/docgen/storyParts';
import { defaultDocOptions, planFiles } from '../lib/docgen/docOptions';
import { generationFolder, workspaceNotebookUrl } from '../lib/workspaceLinks';
import ImplementWizard from './ImplementWizard';
import CalculateValueDialog from '../components/CalculateValueDialog';
import { rememberCard, returnToCard } from '../lib/cardReturn';
import { boxModel } from '../components/ValueBox';
import { moneyText } from '../lib/valueWizard';
import { ValueBulkBar } from '../components/ValueBulkBar';
import GenerateDocsPanel, { DocsRunProgress } from '../components/GenerateDocsPanel';
import { useDocsRun } from '../lib/docsRun.jsx';
import { runWorker, useAutoValue, useValueBulkRun, ValueRunProgress } from '../lib/valueBulkRun';
import { failedReasons, isCalculated, splitByValue, valueItemOf, runProgress } from '../lib/valueBulk';
import { valueShortlist } from '../lib/valueShortlist';
import BulkCalculateDialog from '../components/BulkCalculateDialog';
import UninstallManyDialog from '../components/UninstallManyDialog';
import { builtOnly } from '../lib/uninstallMany';
import { tableOfUseCase, useCalculatedValues } from '../lib/calculatedValue';
import { runValueTotal } from '../lib/runValueTotal';
import { kindFilterLabel, kindFilterOptions, matchesKindFilter } from '../lib/useCaseKind';
import { MVP_FILTERS, START_MVP_LABEL, implementState, mvpFilterMatches, mvpsLiveCount, notebookRunEnded, notebookStatus, versionActive } from '../lib/implementWizard';
import { buildUseCaseList } from '../lib/useCaseList';
import { cardAssetLinks, liveAppRenameStale, renameRestyleSpec, trackBuildSubmit } from '../lib/implementControl';
import UiPageHeader from '../components/ui/PageHeader';
import DemoNote from '../components/DemoNote';
import { readOnlyReason } from '../lib/showcase';
import { ARCHIVE_VIEWS, archiveKeyOf, archiveMapOf, inArchiveView } from '../lib/useCaseArchive';
import QualityGateDrops from '../components/QualityGateDrops';
import { makeApiFetch, makeApiPostJson, makeApiPutJson, requestHeaders, responseError } from '../lib/apiClient';
import MatchResultsPanel from '../components/match/MatchResultsPanel';
import { INSPIRE_ENTRY, RESULTS_PENDING_TEXT, noResultsText, resultsReadFailure, reviewLinkText } from '../lib/runPages';
import ResultsNav, { ResultsTabs, resultsPanel } from '../components/results/ResultsNav';
import { DEFAULT_RESULTS_VIEW, searchWithView, viewOfSearch } from '../lib/resultsView';
import ResultsBusiness from '../components/results/ResultsBusiness';
import ResultsOverview from '../components/results/ResultsOverview';
import ValueMap from '../components/results/ValueMap';
import { infographicFile, INFOGRAPHIC_MIME } from '../lib/docgen/infographicFile';
import { pendingKindsFor } from '../lib/candidates';
import RunOutcomeBar from '../components/results/RunOutcomeBar';
import DocViewer from '../components/DocViewer';
import { sessionCountsLine, sessionFailed, sessionFinished, sessionSucceeded } from '../lib/monitorState';
import { useStrategyDocument } from '../lib/strategyDoc';
import { placeholderWords } from '../lib/placeholderWords';
import { reducedMotion } from '../lib/motion';
import { PlainMessage } from '../components/TechnicalDetails';
import FileProblem from '../components/FileProblem';
import WaitingForAccess from '../components/WaitingForAccess';

/* ── Date formatter for session display ── */
function formatSessionDate(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr.slice(0, 16);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
      ' ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  } catch { return dateStr.slice(0, 16); }
}

// REQ-608 runs#29: the four row orders, shown as chips. The column sorts live on the list headers.

import ValueDisclaimer from '../components/ValueDisclaimer';
import RunHeader from '../components/results/RunHeader';
import { FRAME } from '../lib/layout';
import { anyValued, runValueIn } from '../lib/valueFooter';
import { displayId } from '../../../shared/useCaseId.mjs';

const MAX_LIST_CALLS = 8;

// REQ-C65-005: each type chip is an icon card (ui-flow rule B5: a 2-6 option pressed group has an icon and is at least 56 px tall).
const TYPE_ICONS = { Risk: ShieldAlert, Problem: AlertTriangle, Opportunity: Lightbulb, Improvement: TrendingUp };

export default function ResultsPage({
  settings,
  sessionId: propSessionId,
  embedded = false,
  onOpenImplement,
  onSessionChange,
  link = null,
  notice = '',
  onStart = null,
}) {
  const {
    databricksHost,
    token,
    warehouseId: settingsWarehouseId,
    inspireDatabase: settingsInspireDb,
    notebookPath: settingsNotebookPath,
    serverEnvHasPat,
    showcase = '',
    canManage: canManageApp = true,
  } = settings;

  // Track settings — update when they arrive from bootstrap
  const [inspireDb, setInspireDb] = useState(settingsInspireDb || '');
  const [warehouseId, setWarehouseId] = useState(settingsWarehouseId || '');
  useEffect(() => { if (settingsInspireDb && !inspireDb) setInspireDb(settingsInspireDb); }, [settingsInspireDb]);
  useEffect(() => { if (settingsWarehouseId && !warehouseId) setWarehouseId(settingsWarehouseId); }, [settingsWarehouseId]);

  const [sessions, setSessions] = useState([]);
  const sessionsRef = useRef(sessions); // the latest list, for a read that began before the list arrived
  sessionsRef.current = sessions;
  const [sessionsLoading, setSessionsLoading] = useState(false);
  // "Connecting" is said only when the first runs read has taken over 10 s; before that it is plain loading.
  const [sessionsSlow, setSessionsSlow] = useState(false);
  useEffect(() => {
    if (!sessionsLoading) { setSessionsSlow(false); return undefined; }
    const t = setTimeout(() => setSessionsSlow(true), 10000);
    return () => clearTimeout(t);
  }, [sessionsLoading]);
  const [sessionsError, setSessionsError] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const latestId = useMemo(() => latestRunId(sessions), [sessions]);
  const [results, setResults] = useState(null);
  // The run's output path comes with its results, so the docs folder is set before the (slower) runs list has the run.
  const [runPath, setRunPath] = useState('');
  const [pendingArtifacts, setPendingArtifacts] = useState([]);
  // REQ-126: the steps the run recorded, the same rows the Monitor reads; the Review step bar is built from them.
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isProgressive, setIsProgressive] = useState(false);
  const [usecases, setUsecases] = useState(null);
  const linkRef = useRef(link);
  const pendingUseCase = useRef('');
  const [linkNote, setLinkNote] = useState('');

  /** Re-run artifact list when session or resolved generation folder changes (not blocked by empty prior list). */
  const lastArtifactsLoadKeyRef = useRef('');

  // Filters & sort
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDomain, setFilterDomain] = useState('all');
  const [filterSubdomain, setFilterSubdomain] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [filterTechnique, setFilterTechnique] = useState('all');
  const [filterKind, setFilterKind] = useState('all');
  const [filterQuality, setFilterQuality] = useState('all');
  const [filterBeneficiary, setFilterBeneficiary] = useState('all');
  const [filterSponsor, setFilterSponsor] = useState('all');
  /** `all` | `yes` | `no` — filter by presence of Databricks AI instruction on the use case. */
  const [filterHasGenie, setFilterHasGenie] = useState('all');
  const [filterQualityBar, setFilterQualityBar] = useState('all');
  const [filterMvp, setFilterMvp] = useState('all');
  const [filterValue, setFilterValue] = useState('all'); // REQ-472 (f): all | calculated | not_calculated
  const [filterStrategy, setFilterStrategy] = useState('all');
  const [filterBizPriority, setFilterBizPriority] = useState('all');
  const [filterLevels, setFilterLevels] = useState({});
  const [filterKpi, setFilterKpi] = useState('all');
  // REQ-538: Help me choose. The picked set is plain page state (a reload shows every use case); helpOpen shows the wizard.
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpPicked, setHelpPicked] = useState(null); // { keys: Set, total, chips }
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showBestOfBestOnly, setShowBestOfBestOnly] = useState(false);

  // Favorites — browser localStorage, keyed by content fingerprint (works across sessions)
  const [favorites, setFavorites] = useState(loadFavoritesMap);
  const [demoRefusal, setDemoRefusal] = useState('');
  const refuseInDemo = () => setDemoRefusal(readOnlyReason(true));
  const [waitingBuild, setWaitingBuild] = useState(null);
  const toggleFavorite = useCallback((uc) => {
    const id = favoriteKeyOf(uc);
    if (!id) return;
    if (showcase) { refuseInDemo(); return; }
    setFavorites((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      if (!next[id]) delete next[id];
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch { /* quota / private mode */ }
      return next;
    });
  }, [showcase]);

  const [archiveView, setArchiveView] = useState('active');
  const [archived, setArchived] = useState({});
  // Archiving or unarchiving moves the card to the other view, so the open key is cleared (a stale key made the next row click close instead of open)
  // A demo session is read-only (RC7-A-01): archive is refused with the demo wording before it changes state or storage.

  const [feedbackState, setFeedbackState] = useState({ available: null, latest: [], message: '' });
  const [feedbackRefresh, setFeedbackRefresh] = useState(0);
  const [feedbackBusyKey, setFeedbackBusyKey] = useState('');
  const [feedbackError, setFeedbackError] = useState({ key: '', message: '' });

  // Artifacts state — tree-based with expandable folders
  const [artifactTree, setArtifactTree] = useState({}); // { [path]: { files: [], loading, error } }
  const [artifactsRootFiles, setArtifactsRootFiles] = useState(null);
  const [artifactsLoading, setArtifactsLoading] = useState(false);
  const [artifactsExpanded, setArtifactsExpanded] = useState(false);
  /** Quick Access — Genie notebooks list: collapsed by default to save vertical space */
  const [genieQuickAccessExpanded, setGenieQuickAccessExpanded] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState({});
  // All notebook file paths discovered from the artifacts tree (for "Open in Databricks" links)
  const [allNotebookFiles, setAllNotebookFiles] = useState([]);
  // File preview state
  const [previewFile, setPreviewFile] = useState(null); // path of currently previewed file
  const [previewFrom, setPreviewFrom] = useState(null);
  const [previewData, setPreviewData] = useState(null); // { type: 'pdf'|'csv', url?, rows?, headers? }
  const [previewLoading, setPreviewLoading] = useState(false);
  const [fileProblem, setFileProblem] = useState('');
  // REQ-444: the Domains tree is open by default, on a narrow screen too (there it is a fold above the list).
  const [domainPanelOpen, setDomainPanelOpen] = useState(true);
  // The view (Use cases, Overview) lives in the URL query, so Back, a reload and a shared link land on the same view.
  const [view, setView] = useState(() => viewOfSearch(typeof window !== 'undefined' ? window.location.search : ''));
  const showView = useCallback((next) => {
    setView(next);
    // REQ-444: a view switch lands at the top of the new view, not mid-page where the old one was scrolled.
    window.scrollTo(0, 0);
    const search = searchWithView(window.location.search, next);
    if (search === window.location.search) return;
    const state = window.history.state && typeof window.history.state === 'object' ? window.history.state : {};
    window.history.pushState({ ...state, [INSPIRE_ENTRY]: true }, '', `${window.location.pathname}${search}${window.location.hash}`);
  }, []);
  useEffect(() => {
    const onPop = () => setView(viewOfSearch(window.location.search));
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      // Leaving Results leaves its view behind: ?view= belongs to this page only.
      const search = searchWithView(window.location.search, DEFAULT_RESULTS_VIEW);
      if (search !== window.location.search) window.history.replaceState(window.history.state, '', `${window.location.pathname}${search}${window.location.hash}`);
    };
  }, []);
  const [beneficiaryPanelOpen, setBeneficiaryPanelOpen] = useState(false);
  // REQ-608 results#6: Sponsors, Strategy and Business priorities start open; their few choices are visible.
  const [sponsorPanelOpen, setSponsorPanelOpen] = useState(true);
  const [strategyPanelOpen, setStrategyPanelOpen] = useState(true);
  const [bizPriorityPanelOpen, setBizPriorityPanelOpen] = useState(true);
  const [levelPanelOpen, setLevelPanelOpen] = useState({});
  const [kpiPanelOpen, setKpiPanelOpen] = useState(false);
  // Only one card expanded at a time
  const [expandedUseCase, setExpandedUseCase] = useState(null);
  const [implementUc, setImplementUc] = useState(null);
  const [implementFocus, setImplementFocus] = useState(null);
  const [implementView, setImplementView] = useState({ latest: [], notebook_run: null });
  const [implementRefresh, setImplementRefresh] = useState(0);
  const lastNotebookRun = useRef(null);

  const apiFetch = useMemo(() => makeApiFetch({ token, databricksHost, showcase }), [token, databricksHost, showcase]);
  const apiPostJson = useMemo(() => makeApiPostJson({ token, databricksHost, showcase }), [token, databricksHost, showcase]);
  const apiPutJson = useMemo(() => makeApiPutJson({ token, databricksHost, showcase }), [token, databricksHost, showcase]);

  useEffect(() => {
    if (!selectedSessionId || !inspireDb || !warehouseId) return undefined;
    let live = true;
    const q = new URLSearchParams({ inspire_database: inspireDb, warehouse_id: warehouseId, session_id: String(selectedSessionId) });
    apiFetch(`/api/inspire/usecase-archive?${q}`)
      .then((data) => { if (live) setArchived(archiveMapOf(selectedSessionId, data?.archived)); })
      .catch(() => { if (live) setArchived({}); });
    return () => { live = false; };
  }, [apiFetch, inspireDb, warehouseId, selectedSessionId]);
  const toggleArchive = useCallback((uc) => {
    if (showcase) { refuseInDemo(); return; }
    const key = archiveKeyOf(selectedSessionId, uc);
    if (!key) return;
    const next = !archived[key];
    const flip = (on) => setArchived((prev) => { const map = { ...prev }; if (on) map[key] = true; else delete map[key]; return map; });
    flip(next);
    setExpandedUseCase(null);
    apiPostJson('/api/inspire/usecase-archive', { inspire_database: inspireDb, warehouse_id: warehouseId, session_id: String(selectedSessionId), use_case_id: key.slice(key.indexOf('|') + 1), archived: next })
      .catch((err) => { flip(!next); setDemoRefusal(String(err?.message || err)); });
  }, [showcase, archived, apiPostJson, inspireDb, warehouseId, selectedSessionId]);

  const [portfolioTick, setPortfolioTick] = useState(0);
  const { portfolio } = usePortfolio(apiFetch, inspireDb, warehouseId, portfolioTick);
  const runValueUrl = selectedSessionId && inspireDb && warehouseId
    ? `/api/inspire/value?${valueQuery(inspireDb, warehouseId, { session_id: String(selectedSessionId) })}`
    : '';
  const runValue = useValueRead(apiFetch, runValueUrl, implementRefresh);
  const estimateUrl = runValueUrl ? runValueUrl.replace('/api/inspire/value?', '/api/inspire/value/estimates?') : '';
  const estimates = useValueRead(apiFetch, estimateUrl, implementRefresh);
  const yearlyUrl = runValueUrl ? runValueUrl.replace('/api/inspire/value?', '/api/inspire/value/yearly?') : '';
  const measuredYearly = useValueRead(apiFetch, yearlyUrl, implementRefresh);
  // REQ-438/439: one read for the card statuses and the run panel; a saved value bumps valueTick so both refresh.
  const [valueTick, setValueTick] = useState(0);
  const totalsUrl = runValueUrl ? runValueUrl.replace('/api/inspire/value?', '/api/inspire/value/totals?') : '';
  const valueTotals = useValueRead(apiFetch, totalsUrl, implementRefresh * 1000 + valueTick);
  // FX-104 (REQ-487, REQ-488): the Change run list reads the same all-runs totals the Start page reads: a value box per run and the all-runs number.
  const allRunsUrl = inspireDb && warehouseId && !embedded ? `/api/inspire/value/totals?${valueQuery(inspireDb, warehouseId)}` : '';
  const allTotals = useValueRead(apiFetch, allRunsUrl, valueTick);
  const runValueOf = (sid) => runValueIn(allTotals, sid);

  const resultsDiscoveryType = results?.discovery_type || '';
  const feedbackBusiness = useMemo(() => {
    return runBusiness(sessions.find((s) => String(s.session_id) === String(selectedSessionId)));
  }, [sessions, selectedSessionId]);
  useEffect(() => {
    const business = feedbackBusiness;
    if (!resultsDiscoveryType || !inspireDb || !warehouseId || !business) {
      setFeedbackState({ available: null, latest: [], message: '' });
      return undefined;
    }
    let cancelled = false;
    const q = new URLSearchParams({ inspire_database: inspireDb, warehouse_id: warehouseId, business_name: business });
    apiFetch(`/api/inspire/feedback?${q}`)
      .then((data) => {
        if (!cancelled) setFeedbackState({ available: !!data.available, latest: data.latest || [], message: data.message || '' });
      })
      .catch(() => {
        if (!cancelled) setFeedbackState({ available: null, latest: [], message: '' });
      });
    return () => {
      cancelled = true;
    };
  }, [resultsDiscoveryType, feedbackBusiness, inspireDb, warehouseId, apiFetch, feedbackRefresh]);

  const submitFeedback = useCallback(
    async (uc, info, status, reason) => {
      if (!selectedSessionId || !inspireDb || !warehouseId || !info?.useCaseKey) return;
      setFeedbackBusyKey(info.useCaseKey);
      setFeedbackError({ key: '', message: '' });
      try {
        await apiPostJson('/api/inspire/feedback', {
          inspire_database: inspireDb,
          warehouse_id: warehouseId,
          session_id: String(selectedSessionId),
          use_case_key: info.useCaseKey,
          use_case_id: String(uc?.catalog_no || uc?.No || ''),
          use_case_title: nameOfUseCase(uc),
          status,
          reason,
        });
        setFeedbackRefresh((n) => n + 1);
      } catch (err) {
        const message = String(err?.message || err);
        if (err?.status === 409) setFeedbackState((prev) => ({ ...prev, available: false }));
        setFeedbackError({ key: info.useCaseKey, message, note: Boolean(err?.showcase) });
      } finally {
        setFeedbackBusyKey('');
      }
    },
    [selectedSessionId, inspireDb, warehouseId, apiPostJson]
  );

  /** Re-fetch `__inspire_usecases` rows (e.g. after Genie generation) without reloading results/artifacts. */
  const refreshUsecasesForSession = useCallback(
    async (sid) => {
      if (!sid || !inspireDb || !warehouseId) return;
      const q = new URLSearchParams({
        inspire_database: inspireDb,
        warehouse_id: warehouseId,
        session_id: String(sid),
      });
      try {
        const ucData = await apiFetch(`/api/inspire/usecases?${q}`);
        setUsecases(ucData.usecases?.length > 0 ? ucData.usecases : null);
      } catch {
        /* silent — optional manual refresh still available */
      }
    },
    [apiFetch, inspireDb, warehouseId]
  );

  const updateLiveApp = useCallback(
    async (uc) => {
      const id = String(uc?.No ?? '');
      const q = new URLSearchParams({ inspire_database: inspireDb, warehouse_id: warehouseId, session_id: String(selectedSessionId), use_case_id: id });
      const data = await apiFetch(`/api/inspire/implement/history?${q}`);
      const spec = renameRestyleSpec(data.history, id, nameOfUseCase(uc));
      if (!spec) throw new Error('This use case has no built App to update.');
      const res = await trackBuildSubmit(spec, () => apiPostJson('/api/inspire/implement/submit', { spec }));
      setWaitingBuild(res?.waiting_for_access ? { tables: res.tables || [], uc } : null);
      if (!res?.waiting_for_access) setImplementRefresh((n) => n + 1);
    },
    [apiFetch, apiPostJson, inspireDb, warehouseId, selectedSessionId]
  );

  const renameUseCase = useCallback(
    async (uc, name) => {
      await apiPostJson('/api/inspire/usecase-name', {
        inspire_database: inspireDb,
        warehouse_id: warehouseId,
        session_id: String(selectedSessionId),
        use_case_id: String(uc?.No ?? ''),
        name,
      });
      await refreshUsecasesForSession(selectedSessionId);
    },
    [apiPostJson, inspireDb, warehouseId, selectedSessionId, refreshUsecasesForSession]
  );

  const refreshResultsJsonForSession = useCallback(
    async (sid) => {
      if (!sid || !inspireDb || !warehouseId) return;
      const q = new URLSearchParams({
        inspire_database: inspireDb,
        warehouse_id: warehouseId,
        session_id: String(sid),
      });
      try {
        const data = await apiFetch(`/api/inspire/results?${q}`);
        if (!data?.results || typeof data.results !== 'object') return;
        setResults(data.results);
        setRunPath(String(data.generation_path || ''));
        setPendingArtifacts(Array.isArray(data.pending_artifacts) ? data.pending_artifacts : []);
      } catch {
        /* ignore */
      }
    },
    [apiFetch, inspireDb, warehouseId]
  );

  const implementRunning = implementView.notebook_run?.state === 'running'
    || implementView.latest.some((row) => versionActive(row, row.stalled));
  useEffect(() => {
    if (!selectedSessionId || !inspireDb || !warehouseId) {
      setImplementView({ latest: [], notebook_run: null });
      return undefined;
    }
    let cancelled = false;
    const q = new URLSearchParams({ inspire_database: inspireDb, warehouse_id: warehouseId, session_id: String(selectedSessionId) });
    const load = () => apiFetch(`/api/inspire/implement/history?${q}`)
      .then((data) => { if (!cancelled) setImplementView({ latest: data.latest || [], notebook_run: data.notebook_run || null, loaded: true }); })
      .catch(() => {});
    load();
    const stop = implementRunning ? pollEvery(load, 15000) : null;
    return () => { cancelled = true; if (stop) stop(); };
  }, [selectedSessionId, inspireDb, warehouseId, apiFetch, implementRefresh, implementRunning]);

  useEffect(() => {
    const run = implementView.notebook_run;
    const prev = lastNotebookRun.current;
    lastNotebookRun.current = run;
    if (!selectedSessionId || !notebookRunEnded(prev, run)) return;
    void refreshResultsJsonForSession(selectedSessionId).then(() => refreshUsecasesForSession(selectedSessionId));
  }, [implementView.notebook_run, selectedSessionId, refreshResultsJsonForSession, refreshUsecasesForSession]);

  useEffect(() => {
    if (selectedSessionId) onSessionChange?.(String(selectedSessionId));
  }, [selectedSessionId, onSessionChange]);

  // REQ-427: which assets each use case has (from the tracking rows); REQ-459: no DBU read.
  const [assetFlags, setAssetFlags] = useState(null);
  useEffect(() => {
    setAssetFlags(null);
    // The demo has no tracking table (scripts/showcaseRoutes.mjs NOT_IN_DEMO), so it sends no read.
    if (!selectedSessionId || !inspireDb || !warehouseId || showcase) return undefined;
    let cancelled = false;
    const q = new URLSearchParams({ inspire_database: inspireDb, warehouse_id: warehouseId, session_id: String(selectedSessionId) });
    apiFetch(`/api/inspire/implement/usecase-assets?${q}`).then((data) => { if (!cancelled) setAssetFlags(data.use_cases || {}); }).catch(() => {});
    return () => { cancelled = true; };
  }, [selectedSessionId, inspireDb, warehouseId, apiFetch, implementRefresh, showcase]);

  const implementLatestById = useMemo(
    () => Object.fromEntries(implementView.latest.map((row) => [String(row.use_case_id), row])),
    [implementView.latest],
  );
  const mvpStateOf = (uc) => {
    const tid = trackingIdOf(uc);
    return tid ? implementState(implementLatestById[tid] || null) : null;
  };

  // ── Auto-load sessions when settings are available ──
  const autoLoaded = useRef(false); // a ref, so a doubled effect run (StrictMode) loads the runs once
  useEffect(() => {
    if (autoLoaded.current || !inspireDb || !warehouseId) return;
    autoLoaded.current = true;
    if (propSessionId && !linkRef.current) { setSelectedSessionId(propSessionId); loadResults(propSessionId); } // the opened run reads first; the list fills in beside it
    handleLoadSessions(true);
    if (linkRef.current) openLinkedRun(linkRef.current);
  }, [inspireDb, warehouseId]); // eslint-disable-line react-hooks/exhaustive-deps

  // RC6-G-02: a runs list that failed (offline, busy) loads again by itself when the network returns, and on a 5 s, 10 s, 20 s... backoff while it stays down.
  const reloadRuns = useRef(null);
  reloadRuns.current = () => handleLoadSessions(!selectedSessionId);
  useEffect(() => {
    if (!sessionsError || sessionsLoading) return undefined;
    const again = () => reloadRuns.current();
    window.addEventListener('online', again);
    const t = setTimeout(again, Math.min(60000, 5000 * 2 ** Math.min(retryN.current++, 4)));
    return () => { window.removeEventListener('online', again); clearTimeout(t); };
  }, [sessionsError, sessionsLoading]);
  const retryN = useRef(0);

  const openLinkedRun = async (linked) => {
    if (!linked.valid) {
      setLinkNote(reviewLinkText(linked, inspireDb));
      return;
    }
    setSelectedSessionId(linked.sessionId);
    pendingUseCase.current = linked.useCaseId;
    const outcome = await loadResults(linked.sessionId);
    if (outcome !== 'found') pendingUseCase.current = '';
    if (outcome === 'missing' || outcome === 'denied') setSelectedSessionId(null);
  };

  const handleLoadSessions = async (autoLoad = false) => {
    if (!inspireDb || !warehouseId) return;
    if (!autoLoad) setPortfolioTick((n) => n + 1);
    setSessionsLoading(true);
    setSessionsError('');
    try {
      const q = new URLSearchParams({
        inspire_database: inspireDb,
        warehouse_id: warehouseId,
        all: '1', // REQ-444: the same list Start counts, not its first 20
      });
      const data = await apiFetch(`/api/inspire/sessions?${q}`);
      const loadedSessions = data.sessions || [];
      noteRunCurrencies(loadedSessions);
      setSessions(loadedSessions);
      retryN.current = 0;

      if (loadedSessions.length === 0) return; // show "no sessions" message

      // Auto-select & auto-load results ONLY on mount auto-load
      if (autoLoad && !linkRef.current) {
        const completed = loadedSessions.find(sessionSucceeded);
        const target = propSessionId
          ? loadedSessions.find((s) => String(s.session_id) === String(propSessionId))
          : completed;
        if (target && !propSessionId) {
          setSelectedSessionId(target.session_id);
          // Don't await — let it run and update loading/results independently
          loadResults(target.session_id, target);
        }
      }
    } catch (err) {
      setSessionsError(err.message || 'go/inspire could not load the runs.');
      console.warn('Failed to load sessions:', err.message);
    } finally {
      setSessionsLoading(false);
    }
  };

  const loadResults = async (sid, run) => {
    setLoading(true);
    setError('');
    setResults(null);
    setRunPath('');
    setUsecases(null);
    setIsProgressive(false);
    setArtifactsRootFiles(null);
    setArtifactTree({});
    setAllNotebookFiles([]);
    setPreviewFile(null);
    setPreviewFrom(null);
    setPreviewData(null);
    setArtifactsExpanded(false);
    setFilterStrategy('all');
    setFilterBizPriority('all');
    lastArtifactsLoadKeyRef.current = '';
    try {
      const q = new URLSearchParams({
        inspire_database: inspireDb,
        warehouse_id: warehouseId,
      });
      if (sid) q.set('session_id', sid);
      // Try final results_json first
      const data = await apiFetch(`/api/inspire/results?${q}`);
      if (data.results) {
        // Await usecases before committing results so the first paint includes notebook_path / genie fields from __inspire_usecases when present.
        let loadedUsecases = null;
        try {
          const ucData = await apiFetch(`/api/inspire/usecases?${q}`);
          if (ucData.usecases?.length > 0) loadedUsecases = ucData.usecases;
        } catch { /* silent */ }
        setResults(data.results);
        setRunPath(String(data.generation_path || ''));
        setPendingArtifacts(Array.isArray(data.pending_artifacts) ? data.pending_artifacts : []);
        setUsecases(loadedUsecases);
        return 'found';
      }
      if (sid && data.found === false) {
        setError(reviewLinkText({ sessionId: String(sid), valid: true }, inspireDb, 'missing'));
        return 'missing';
      }

      // No final results — try progressive results from __inspire_step
      const stepData = await apiFetch(`/api/inspire/step-results?${q}`);
      if (stepData.results && stepData.results._use_case_count > 0) {
        let loadedUsecases = null;
        try {
          const ucData = await apiFetch(`/api/inspire/usecases?${q}`);
          if (ucData.usecases?.length > 0) loadedUsecases = ucData.usecases;
        } catch { /* silent */ }
        setResults(stepData.results);
        setUsecases(loadedUsecases);
        setIsProgressive(true);
        return 'found';
      }

      setError(noResultsText(run || sessionsRef.current.find((s) => String(s.session_id) === String(sid)), { inMonitor: embedded }));
      return 'pending';
    } catch (err) {
      const failure = resultsReadFailure(err, { sid, inspireDb });
      setError(failure.message);
      return failure.outcome;
    } finally {
      setLoading(false);
    }
  };

  // ── Extract use cases (defensive — guard against non-array shapes) ──
  const builtUseCases = useMemo(() => buildUseCaseList(results, usecases), [results, usecases]);
  const [calcFor, setCalcFor] = useState(null);
  const calcBack = useRef(null);
  const openCalc = (uc) => { if (showcase) { refuseInDemo(); return; } calcBack.current = rememberCard(trackingIdOf(uc)); setCalcFor(uc); };
  const closeCalc = () => { setCalcFor(null); returnToCard(calcBack.current); calcBack.current = null; };
  const [bulkPicked, setBulkPicked] = useState(() => new Set());
  const bulkRun = useValueBulkRun();
  const docsRun = useDocsRun();
  const docsPanelOpen = Boolean(docsRun.run?.open && docsRun.run.sessionId === String(selectedSessionId ?? ''));
  // REQ-525: the line shows on Review whichever run is open; Open on a run of another session switches to that session, so its dialog (per-file status) shows.
  const docsSid = docsRun.run?.open ? docsRun.run.sessionId : '';
  useEffect(() => {
    const target = docsSid && docsSid !== String(selectedSessionId ?? '') ? sessions.find((x) => String(x.session_id) === docsSid) : null;
    if (target) { setSelectedSessionId(target.session_id); loadResults(target.session_id, target); }
  }, [docsSid]); // eslint-disable-line react-hooks/exhaustive-deps
  const calculated = useCalculatedValues({ apiFetch: showcase ? null : apiFetch, apiPostJson, apiPutJson, inspireDatabase: inspireDb, warehouseId, sessionId: selectedSessionId });
  // REQ-814/815: a use case's tier (Invest, Plan, Explore, Investigate) is its band on the priority chart, from the run's scores and values.
  const tierOfUc = useMemo(() => { const t = tiersOfUseCases(builtUseCases, docValuesOf({ byId: calculated.byId, totals: valueTotals })); return new Map(builtUseCases.map((u, i) => [u, t[i]])); }, [builtUseCases, calculated.byId, valueTotals]);
  const valuesForDialog = useMemo(() => ({
    ...calculated,
    run: async (...a) => { const got = await calculated.run(...a); setValueTick((n) => n + 1); return got; },
    undo: async (...a) => { const got = await calculated.undo(...a); setValueTick((n) => n + 1); return got; },
  }), [calculated]);
  // REQ-443: a row of the run for this session that turns done puts its reply into the cards, once per reply; on remount the replies are put in again.
  const absorbed = useRef(new WeakSet());
  const bulkHere = bulkRun.run && bulkRun.run.sessionId === String(selectedSessionId ?? '') ? bulkRun.run : null;
  useEffect(() => {
    if (!bulkHere) return;
    let any = false;
    for (const r of bulkHere.rows) {
      const got = r.state === 'done' ? bulkHere.gots[r.id] : null;
      if (got && !absorbed.current.has(got)) { absorbed.current.add(got); calculated.absorb(r.id, got); any = true; }
    }
    if (any) setValueTick((n) => n + 1);
  }, [bulkHere, calculated.absorb]); // eslint-disable-line react-hooks/exhaustive-deps
  // REQ-464: the use cases of the run that are being worked on now; their value boxes glow.
  const runDoneIds = useMemo(() => new Set((bulkHere?.rows || []).filter((r) => r.state === 'done').map((r) => String(r.id))), [bulkHere]);
  const bulkWhy = useMemo(() => failedReasons(bulkHere?.rows || []), [bulkHere]);
  const bulkWorking = useMemo(() => new Set((bulkHere?.rows || []).filter((r) => r.state === 'working').map((r) => r.id)), [bulkHere]);
  // D00-5b: the backend says on the run's row whether this person may save into it; a reader makes no owners-only call (a row without the flag is editable).
  const mayEdit = sessions.find((s) => String(s.session_id) === String(selectedSessionId))?.mayEdit !== false;
  useAutoValue({ useCases: builtUseCases, calculated, apiPostJson, apiPutJson, showcase, mayEdit: sessions.find((s) => String(s.session_id) === String(selectedSessionId))?.mayEdit === true, inspireDb, warehouseId, sessionId: selectedSessionId });
  const scrollToCard = useCallback((id) => {
    const el = document.querySelector(`[data-use-case-no="${String(id).replace(/"/g, '')}"]`);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    el.setAttribute('data-value-pulse', 'on');
    el.animate?.([{ boxShadow: '0 0 0 0 color-mix(in srgb, var(--color-db-red) 50%, transparent)' }, { boxShadow: '0 0 0 16px color-mix(in srgb, var(--color-db-red) 0%, transparent)' }], { duration: 1400 });
    setTimeout(() => el.removeAttribute('data-value-pulse'), 1400);
  }, []);
  // A row of the run's value leads to its card, which only exists in the Use cases view.
  const onRunValueRow = (id) => {
    showView('usecases');
    requestAnimationFrame(() => requestAnimationFrame(() => scrollToCard(id)));
  };
  const bizPriorities = useMemo(() => knownPriorities(results), [results]);
  const strategy = useMemo(() => strategyContext(results), [results]);

  // ── Resolve table from registry ──
  const tableRegistry = results?.table_registry;
  const resolveTable = useCallback((id) => {
    if (!tableRegistry || !id) return id;
    return tableRegistry[id] || id;
  }, [tableRegistry]);

  // ── Filter & sort ──
  let filteredUseCases = [];
  try {
    filteredUseCases = builtUseCases
      .filter((uc) => {
        if (!uc || typeof uc !== 'object') return false;
        if (filterDomain !== 'all' && uc._domain !== filterDomain) return false;
        if (filterSubdomain !== 'all' && String(uc.Subdomain || '') !== filterSubdomain) return false;
        if (filterPriority !== 'all' && tierOfUc.get(uc) !== filterPriority)
          return false;
        if (filterType !== 'all' && uc.type !== filterType) return false;
        if (filterTechnique !== 'all' && String(fieldOf(uc, 'Analytics Technique', 'analytics_technique') || '') !== filterTechnique) return false;
        if (!matchesKindFilter(uc._v130?.kind, filterKind)) return false;
        if (filterQuality !== 'all' && String(uc.Quality || '') !== filterQuality) return false;
        if (filterBeneficiary !== 'all' && beneficiaryFromUc(uc) !== filterBeneficiary) return false;
        if (filterSponsor !== 'all' && sponsorFromUc(uc) !== filterSponsor) return false;
        if (filterStrategy !== 'all' && !matchesStrategyFilter(uc._v130, filterStrategy)) return false;
        if (!Object.values(filterLevels).every((value) => matchesStrategyFilter(uc._v130, value))) return false;
        if (!matchesKpiFilter(uc._v130, filterKpi)) return false;
        if (filterBizPriority !== 'all' && !priorityMatches(uc._v130?.priorityText, bizPriorities).includes(filterBizPriority)) return false;
        if (filterHasGenie === 'yes' && !hasGenieInstruction(uc)) return false;
        if (filterHasGenie === 'no' && hasGenieInstruction(uc)) return false;
        if (!qualityBarFilterMatches(filterQualityBar, uc)) return false;
        if (!mvpFilterMatches(filterMvp, mvpStateOf(uc))) return false;
        if (filterValue !== 'all' && isCalculated(calculated.byId[trackingIdOf(uc)]) !== (filterValue === 'calculated')) return false;
        if (searchQuery) {
          const q = searchQuery.trim().toLowerCase();
          const shown = cardTitlesOfUseCase(uc);
          return [uc.Name, shown.title, shown.subtitle, uc.Statement, uc.Solution, fieldOf(uc, 'Business Value', 'business_value'),
            beneficiaryFromUc(uc), sponsorFromUc(uc), uc._domain, uc.Subdomain, fieldOf(uc, 'Analytics Technique', 'analytics_technique')]
            .some((text) => String(text || '').toLowerCase().includes(q));
        }
        return true;
      })
      .sort((a, b) => {
        const meetsFirst = compareMeetsQualityBarFirst(a, b);
        if (meetsFirst !== 0) return meetsFirst;
        const starred = compareBestOfBestFirst(a._v130, b._v130);
        if (starred !== 0) return starred;
        const sa = inspireScoreFromUc(a) ?? -Infinity;
        const sb = inspireScoreFromUc(b) ?? -Infinity;
        if (sb !== sa) return sb - sa;
        return nameOfUseCase(a).localeCompare(nameOfUseCase(b));
      });
  } catch (err) {
    console.error('Error filtering/sorting use cases:', err);
    filteredUseCases = builtUseCases;
  }

  if (showBestOfBestOnly) {
    filteredUseCases = filteredUseCases.filter((uc) => uc?._v130?.bestOfBest);
  }
  const starredCount = builtUseCases.filter((uc) => uc?._v130?.bestOfBest).length;

  const isArchivedUc = (uc) => Boolean(archived[archiveKeyOf(selectedSessionId, uc)]);
  const archivedCount = builtUseCases.filter(isArchivedUc).length;
  const archiveCounts = { active: builtUseCases.length - archivedCount, archived: archivedCount };
  filteredUseCases = filteredUseCases.filter((uc) => inArchiveView(archiveView, isArchivedUc(uc)));

  const helpKeyOf = (uc) => `${cardKeyOf(uc)}\u0001${uc?.Name ?? ''}`;
  if (helpPicked) filteredUseCases = filteredUseCases.filter((uc) => helpPicked.keys.has(helpKeyOf(uc)));

  // Apply favorites filter
  if (showFavoritesOnly) {
    filteredUseCases = filteredUseCases.filter((uc) => {
      const k = favoriteKeyOf(uc);
      return k && favorites[k];
    });
  }
  // REQ-512: every column header sorts the rows (a click flips the direction); the list opens on value a year, highest first (T-595-01).
  const [colSort, setColSort] = useState({ key: 'value', dir: 'desc' });
  const MVP_RANK = { ready: 0, in_progress: 1, held: 2, unmet: 3, failed: 4, not_started: 5 };
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const valueAmountOf = (uc) => {
    const id = trackingIdOf(uc);
    return boxModel({ yearly: calculated.byId[id]?.yearly || measuredYearly?.use_cases?.[id] || null, summary: valueTotals?.use_cases?.[id] ?? null }).amount ?? null;
  };
  // REQ-610: the Overview table reads the same amounts as the workbook and shows them in the run's own currency; both are stable between renders so the table's rows memoise.
  const overviewValueOf = useCallback(valueAmountOf, [calculated.byId, measuredYearly, valueTotals]); // eslint-disable-line react-hooks/exhaustive-deps
  const overviewMoneyText = useCallback((amount) => moneyText(runCurrencyOf(selectedSessionId, null), amount), [selectedSessionId]);
  const COLUMN_COMPARE = {
    no: (a, b) => trackingIdOf(a).localeCompare(trackingIdOf(b), undefined, { numeric: true }),
    name: (a, b) => nameOfUseCase(a).localeCompare(nameOfUseCase(b)),
    mvp: (a, b) => cmp(MVP_RANK[mvpStateOf(a)?.group] ?? 5, MVP_RANK[mvpStateOf(b)?.group] ?? 5),
    docs: docsMadeCompare, // C38-C03ar1-05: the first click lists the rows with docs first; the second reverses them
    score: (a, b) => cmp(inspireScoreFromUc(a) ?? -Infinity, inspireScoreFromUc(b) ?? -Infinity),
  };
  // The six column headers are sort buttons (REQ-512 item 35) and the Sort chips offer the four row orders.
  const COLUMN_SORT_LABELS = [['no', '#'], ['name', 'Use case'], ['mvp', 'MVP'], ['docs', 'Docs'], ['score', 'Score'], ['value', 'Value a year']];
  // A header click sorts that column ascending, a second click flips it; a column sort replaces the picked Sort chip.
  const toggleColSort = (key) => setColSort((cur) => ({ key, dir: cur?.key === key && cur.dir === 'asc' ? 'desc' : 'asc' }));
  const ariaSortOf = (key) => (colSort?.key === key ? (colSort.dir === 'asc' ? 'ascending' : 'descending') : 'none');
  if (colSort) {
    const sign = colSort.dir === 'asc' ? 1 : -1;
    const nullsLastOf = { value: valueAmountOf }[colSort.key];
    filteredUseCases = nullsLastOf ? sortedNullsLast(filteredUseCases, nullsLastOf, sign) : sortedColumn(filteredUseCases, COLUMN_COMPARE[colSort.key], colSort.dir);
  }
  // REQ-AUD-01: the list opens on the value shortlist (at most 20, calculated first); "Show all N" is the full list. A column sort other than value keeps its order inside the shortlist.
  const [showAllUcs, setShowAllUcs] = useState(false);
  const allFilteredUseCases = filteredUseCases;
  const shortlisted = valueShortlist(filteredUseCases, calculated.byId, trackingIdOf);
  const shortlistOn = !showAllUcs && shortlisted.shortlist.length < shortlisted.total;
  const notCalculatedShown = shortlisted.shortlist.filter((e) => e.notYetCalculated).length;
  if (shortlistOn) {
    const keep = new Set(shortlisted.shortlist.map((e) => e.uc));
    filteredUseCases = colSort?.key === 'value' && colSort.dir === 'desc' ? shortlisted.shortlist.map((e) => e.uc) : filteredUseCases.filter((uc) => keep.has(uc));
  }
  // REQ-441: pick cards and calculate their value from the defaults. Not in the demo (no ledger) and not without a database and warehouse.
  const bulkOn = !showcase && Boolean(inspireDb && warehouseId && selectedSessionId);
  // REQ-444: a selection belongs to the run it was made in; changing the run clears it, so a bulk action never sends another run's ids.
  useEffect(() => { setBulkPicked(new Set()); }, [selectedSessionId]);
  const bulkIds = filteredUseCases.map((uc) => trackingIdOf(uc)).filter((id) => id && bulkPicked.has(id));
  const setBulkPick = (id, on) => setBulkPicked((prev) => { const next = new Set(prev); if (on) next.add(id); else next.delete(id); return next; });
  const [docsMadeIds, setDocsMadeIds] = useState(() => new Set()); // REQ-562: use cases the wizard just saved documents for (the listing catches up after)
  const [docsUcsRaw, setDocsUcs] = useState(null); // the use cases the Strategy Docs wizard is open for (one row, or the ticked rows)
  const docsUcs = useMemo(() => docsUcsRaw?.map((uc) => ({ ...uc, mvp_live: mvpsLiveCount([mvpStateOf(uc)]) === 1 })) ?? null, [docsUcsRaw, implementLatestById]); // eslint-disable-line react-hooks/exhaustive-deps -- F18: the docs count the same live MVPs as Results
  // REQ-512 D1: there is no bulk build API, so "Build MVP for N" opens the MVP wizard once per use case; buildQueue says where it is.
  const [buildQueue, setBuildQueue] = useState({ left: [], total: 0 });
  const startBuildQueue = (ucs) => {
    const [first, ...rest] = ucs;
    if (!first) return;
    setBuildQueue({ left: rest, total: ucs.length });
    startImplement(first);
  };
  const stepBuildQueue = () => {
    const [next, ...rest] = buildQueue.left;
    if (!next) { if (buildQueue.total) setBuildQueue({ left: [], total: 0 }); return false; }
    setBuildQueue({ ...buildQueue, left: rest });
    startImplement(next);
    return true;
  };
  // REQ-784: Calculate value for the ticked use cases: at once when none has a value, else the dialog asks which ones.
  const [calcAsk, setCalcAsk] = useState(null);
  const [uninstallAsk, setUninstallAsk] = useState(null); // REQ-802: the ticked use cases the Uninstall Apps dialog is open for
  const startCalc = (ucs) => bulkRun.start({ sessionId: selectedSessionId, items: ucs.map(valueItemOf), worker: runWorker({ apiPostJson, apiPutJson, inspireDb, warehouseId, sessionId: selectedSessionId }) });
  const askCalc = () => { const s = splitByValue(pickedUseCases(), calculated.byId); if (s.have.length) setCalcAsk({ ...s, all: pickedUseCases() }); else startCalc(s.none); };
  const pickedUseCases = () => filteredUseCases.filter((uc) => bulkIds.includes(trackingIdOf(uc)));
  const cardKeys = new Map();
  const usedCardKeys = new Set();
  for (const [idx, uc] of filteredUseCases.entries()) {
    const base = cardKeyOf(uc, idx);
    const key = usedCardKeys.has(base) ? `${base}#${idx}` : base;
    usedCardKeys.add(key);
    cardKeys.set(uc, key);
  }

  const domains = [
    ...new Set(builtUseCases.map((uc) => uc?._domain).filter(Boolean)),
  ];
  const types = [
    ...new Set(builtUseCases.map((uc) => uc?.type).filter(Boolean)),
  ];
  const techniques = [
    ...new Set(builtUseCases.map((uc) => fieldOf(uc, 'Analytics Technique', 'analytics_technique')).filter(Boolean)),
  ];
  const kindOptions = kindFilterOptions(builtUseCases.map((uc) => uc?._v130?.kind));
  const qualities = [
    ...new Set(builtUseCases.map((uc) => uc?.Quality).filter(Boolean)),
  ];

  const beneficiaries = [
    ...new Set(builtUseCases.map(beneficiaryFromUc).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));
  const sponsors = [
    ...new Set(builtUseCases.map(sponsorFromUc).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));

  const beneficiaryCounts = {};
  for (const uc of builtUseCases) {
    const b = beneficiaryFromUc(uc);
    if (b) beneficiaryCounts[b] = (beneficiaryCounts[b] || 0) + 1;
  }
  const sponsorCounts = {};
  for (const uc of builtUseCases) {
    const s = sponsorFromUc(uc);
    if (s) sponsorCounts[s] = (sponsorCounts[s] || 0) + 1;
  }

  const v130Session = !!(results && (results.discovery_type || results.strategy_coverage));
  const strategyFilter = strategyFilterOptions(builtUseCases.map((uc) => uc?._v130), results?.strategy_coverage?.entries);
  const strategyOptions = strategyFilter.notAligned > 0 && strategy.hasEntries
    ? [...strategyFilter.options, { value: NOT_ALIGNED_FILTER, label: STRATEGY_NOT_TIED, count: strategyFilter.notAligned, depth: 0 }]
    : strategyFilter.options;
  const levelFilters = strategyLevelFilters(builtUseCases.map((uc) => uc?._v130), results?.strategy_coverage?.entries, strategy);
  if (levelFilters.length && strategyFilter.notAligned > 0 && strategy.hasEntries) {
    levelFilters[0].options.push({ value: NOT_ALIGNED_FILTER, label: STRATEGY_NOT_TIED, count: strategyFilter.notAligned, depth: 0 });
  }
  const kpiOptions = strategy.levelNames.length ? kpiFilterOptions(builtUseCases.map((uc) => uc?._v130)) : [];
  const bizPriorityCounts = {};
  let bizPriorityUseCases = 0;
  for (const uc of builtUseCases) {
    const matched = priorityMatches(uc?._v130?.priorityText, bizPriorities);
    if (matched.length) bizPriorityUseCases += 1;
    for (const bp of matched) bizPriorityCounts[bp] = (bizPriorityCounts[bp] || 0) + 1;
  }
  const bizPriorityOptions = bizPriorities
    .filter((bp) => bizPriorityCounts[bp])
    .map((bp) => ({ value: bp, label: placeholderWords(bp), count: bizPriorityCounts[bp] }));
  const foundationsList = results?.foundations;
  const foundationsById = useMemo(
    () => new Map((Array.isArray(foundationsList) ? foundationsList : []).map((f) => [String(f.id), f])),
    [foundationsList],
  );
  const useCaseById = new Map();
  for (const uc of builtUseCases) {
    for (const id of [uc?.catalog_no, uc?.No, uc?.id]) {
      if (id != null && String(id).trim() && !useCaseById.has(String(id).trim())) useCaseById.set(String(id).trim(), uc);
    }
  }
  const describeUseCase = (id) => {
    const uc = useCaseById.get(String(id ?? '').trim());
    return uc
      ? { name: nameOfUseCase(uc) || displayId(id), domain: String(uc._domain || ''), score: inspireScoreFromUc(uc), useCase: uc.No ? uc : null }
      : null;
  };
  const feedbackLatest = useMemo(() => latestFeedbackMap(feedbackState.latest), [feedbackState.latest]);

  // Compute subdomain counts by domain
  const subdomainsByDomain = {};
  for (const uc of builtUseCases) {
    const d = uc?._domain || 'Unknown';
    const sd = String(uc?.Subdomain || '');
    if (!sd) continue;
    if (!subdomainsByDomain[d]) subdomainsByDomain[d] = {};
    subdomainsByDomain[d][sd] = (subdomainsByDomain[d][sd] || 0) + 1;
  }

  const techniqueCount = techniques.length;
  const uniqueSubdomainCount = new Set(builtUseCases.map((uc) => String(uc?.Subdomain || '').trim()).filter(Boolean)).size;

  let _scoreSum = 0;
  let _scoreN = 0;
  for (const uc of builtUseCases) {
    const sc = inspireScoreFromUc(uc);
    if (sc != null && Number.isFinite(sc)) {
      _scoreSum += sc;
      _scoreN += 1;
    }
  }
  const avgInspireScore = _scoreN > 0 ? _scoreSum / _scoreN : null;

  // Compute domain counts for sidebar
  const domainCounts = {};
  for (const uc of builtUseCases) {
    const d = uc?._domain || 'Unknown';
    domainCounts[d] = (domainCounts[d] || 0) + 1;
  }

  const hasActiveFilters =
    searchQuery ||
    filterDomain !== 'all' ||
    filterSubdomain !== 'all' ||
    filterPriority !== 'all' ||
    filterType !== 'all' ||
    filterTechnique !== 'all' ||
    filterKind !== 'all' ||
    filterQuality !== 'all' ||
    filterBeneficiary !== 'all' ||
    filterSponsor !== 'all' ||
    filterStrategy !== 'all' ||
    filterBizPriority !== 'all' ||
    Object.keys(filterLevels).length > 0 ||
    filterKpi !== 'all' ||
    filterHasGenie !== 'all' ||
    filterQualityBar !== 'all' ||
    filterMvp !== 'all' ||
    filterValue !== 'all' ||
    showBestOfBestOnly ||
    showFavoritesOnly;

  const clearAllFilters = () => {
    setSearchQuery(''); setFilterDomain('all'); setFilterSubdomain('all');
    setFilterPriority('all'); setFilterType('all'); setFilterTechnique('all'); setFilterKind('all');
    setFilterQuality('all');
    setFilterBeneficiary('all'); setFilterSponsor('all');
    setFilterStrategy('all'); setFilterBizPriority('all');
    setFilterLevels({}); setFilterKpi('all');
    setFilterHasGenie('all');
    setFilterQualityBar('all');
    setFilterMvp('all');
    setFilterValue('all');
    setShowBestOfBestOnly(false);
    setShowFavoritesOnly(false);
  };

  const openUseCase = (uc) => {
    const no = String(uc?.No ?? '').trim();
    if (!no) return;
    clearAllFilters();
    showView('usecases');
    setArchiveView(isArchivedUc(uc) ? 'archived' : 'active');
    setShowFavoritesOnly(false);
    setExpandedUseCase(cardKeyOf(uc));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const card = [...document.querySelectorAll('[data-use-case-no]')].find((el) => el.getAttribute('data-use-case-no') === no);
      if (card) card.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
    }));
  };

  // REQ-441 / REQ-516: failed value rows grow (reason, Retry) after the open row was scrolled to; once the auto run ends, bring the open row back into view.
  const bulkRunning = Boolean(bulkHere?.running);
  useEffect(() => {
    if (bulkRunning) return;
    const row = document.querySelector('[data-use-case-row][data-open]');
    const r = row?.getBoundingClientRect();
    if (r && (r.top < 0 || r.bottom > window.innerHeight)) row.scrollIntoView({ block: 'nearest' });
  }, [bulkRunning]);

  useEffect(() => {
    const want = pendingUseCase.current;
    if (!want || !results || loading) return;
    pendingUseCase.current = '';
    const uc = linkedUseCase(builtUseCases, want);
    if (uc) openUseCase(uc);
    else setLinkNote(reviewLinkText(linkRef.current, inspireDb, 'no_use_case'));
  }, [results, loading, builtUseCases]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load generation artifacts — tries multiple path variations
  const artifactHeaders = useCallback(() => requestHeaders(token, databricksHost, {}, showcase), [token, databricksHost, showcase]);

  // REQ-E2E-02: Review lists this run's folder with a bounded number of calls (breadth first, MAX_LIST_CALLS in all); deeper folders list when opened.
  const deepScanFolder = useCallback(async (folders, budget) => {
    const headers = artifactHeaders();
    const discovered = [];
    const queue = [...folders];
    while (queue.length && budget.left > 0) {
      const dir = queue.shift();
      budget.left -= 1;
      try {
        const resp = await fetch(`/api/workspace/list?path=${encodeURIComponent(dir)}`, { headers });
        if (!resp.ok) { await responseError(resp); continue; }
        const data = await resp.json();
        const files = visibleArtifactFiles(data.files);
        setArtifactTree(prev => ({ ...prev, [dir]: { files, loading: false, error: null } }));
        for (const f of files) { if (f.is_directory) queue.push(f.path); else discovered.push(f.path); }
      } catch { /* silent */ }
    }
    setAllNotebookFiles(prev => [...new Set([...prev, ...discovered])]);
  }, [token, artifactHeaders]);

  const loadArtifacts = useCallback(async (genPath, { shallow = false } = {}) => {
    if (!genPath) return;
    setArtifactsLoading(true);
    const headers = artifactHeaders();
    const budget = { left: MAX_LIST_CALLS };

    for (const path of expandWorkspaceListCandidates(genPath)) {
      if (budget.left <= 0) break;
      budget.left -= 1;
      try {
        const resp = await fetch(`/api/workspace/list?path=${encodeURIComponent(path)}&optional=1`, { headers });
        if (!resp.ok) await responseError(resp.clone());
        if (resp.ok) {
          const data = await resp.json();
          if (data.files && data.files.length > 0) {
            setArtifactsRootFiles(visibleArtifactFiles(data.files));
            setArtifactsExpanded(true);
            setArtifactsLoading(false);
            if (!shallow) deepScanFolder(data.files.filter((f) => f.is_directory).map((f) => f.path), budget);
            return;
          }
        }
      } catch { /* try next */ }
    }
    setArtifactsRootFiles([]);
    setArtifactsLoading(false);
  }, [token, databricksHost, artifactHeaders, deepScanFolder]);

  const loadFolder = useCallback(async (folderPath) => {
    if (!folderPath) return;
    setArtifactTree(prev => ({ ...prev, [folderPath]: { files: [], loading: true, error: null } }));
    const headers = artifactHeaders();
    try {
      const resp = await fetch(`/api/workspace/list?path=${encodeURIComponent(folderPath)}`, { headers });
      const refused = resp.ok ? null : await responseError(resp.clone());
      if (resp.ok) {
        const data = await resp.json();
        setArtifactTree(prev => ({ ...prev, [folderPath]: { files: visibleArtifactFiles(data.files), loading: false, error: null } }));
      } else {
        setArtifactTree(prev => ({ ...prev, [folderPath]: { files: [], loading: false, error: refused.dialog ? null : 'Could not list folder' } }));
      }
    } catch {
      setArtifactTree(prev => ({ ...prev, [folderPath]: { files: [], loading: false, error: 'Network error' } }));
    }
  }, [token, artifactHeaders]);

  const toggleFolder = useCallback((folderPath) => {
    setExpandedFolders(prev => {
      const next = { ...prev, [folderPath]: !prev[folderPath] };
      // Load folder contents if expanding and not yet loaded
      if (next[folderPath] && !artifactTree[folderPath]) {
        loadFolder(folderPath);
      }
      return next;
    });
  }, [artifactTree, loadFolder]);

  const exportedFile = useCallback(async (filePath, fileName, action) => {
    setFileProblem('');
    const resp = await fetch(`/api/workspace/export?path=${encodeURIComponent(filePath)}`, { headers: artifactHeaders() }).catch(() => null);
    const refused = resp && !resp.ok ? await responseError(resp.clone()) : null;
    const blob = resp?.ok ? await resp.blob().catch(() => null) : null;
    if (blob) return blob;
    if (!refused?.dialog) setFileProblem(await fileProblemText(action, fileName, resp?.ok ? null : resp));
    return null;
  }, [artifactHeaders]);

  const downloadFile = useCallback(async (filePath, fileName) => {
    const blob = await exportedFile(filePath, fileName, 'download');
    if (blob) saveBlob(blob, fileName);
  }, [exportedFile]);

  // C25 (REQ-559): View opens a document in a modal over the page (DocViewer); Go to asset marks a file in Overview > Documents and switches to it.
  const [docView, setDocView] = useState(null);
  const [assetFocus, setAssetFocus] = useState('');
  const viewFile = useCallback((path, name) => setDocView({ path, name }), []);
  const [overviewPanel, setOverviewPanel] = useState('story'); // C28 (REQ-568): the left panel of Overview, Story or Documents
  const goToAsset = useCallback((path) => { setAssetFocus(typeof path === 'string' ? path : ''); setOverviewPanel('documents'); showView('overview'); }, [showView]);

  const openFileInTab = useCallback(async (filePath, fileName) => {
    const tab = window.open('', '_blank');
    const blob = await exportedFile(filePath, fileName, 'open');
    if (!blob) {
      tab?.close();
      return;
    }
    const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
    if (tab) tab.location.href = url;
    else window.open(url, '_blank');
  }, [exportedFile]);

  // Toggle inline preview for a file
  const togglePreview = useCallback(async (filePath, fileName, from) => {
    if (previewFile === filePath && previewFrom !== from) {
      setPreviewFrom(from);
      return;
    }
    // Toggle off if same file
    if (previewFile === filePath) {
      if (previewData?.url) URL.revokeObjectURL(previewData.url);
      setPreviewFile(null);
      setPreviewFrom(null);
      setPreviewData(null);
      return;
    }
    setPreviewFile(filePath);
    setPreviewFrom(from);
    setPreviewData(null);
    setPreviewLoading(true);
    const headers = artifactHeaders();
    let resp = null;
    let refusal = null;
    try {
      resp = await fetch(`/api/workspace/export?path=${encodeURIComponent(filePath)}`, { headers });
      if (!resp.ok) { refusal = await responseError(resp.clone()); throw new Error('fetch failed'); }
      const ext = fileExtension({ name: fileName });
      if (ext === 'pdf') {
        const blob = new Blob([await resp.blob()], { type: 'application/pdf' });
        setPreviewData({ type: 'pdf', url: URL.createObjectURL(blob) });
      } else if (ext === 'csv') {
        setPreviewData({ type: 'csv', ...csvPreview(await resp.text()) });
      } else if (ext === 'xlsx') {
        const buf = await resp.arrayBuffer();
        try {
          const { readSheet } = await import('read-excel-file/browser');
          setPreviewData({ type: 'csv', ...sheetPreview(await readSheet(buf)) });
        } catch {
          setPreviewData({ type: 'error', message: EXCEL_UNREADABLE });
        }
      } else if (ext === 'xls') {
        setPreviewData({ type: 'error', message: EXCEL_OLD_FORMAT });
      } else if (ext === 'md' || ext === 'json') {
        setPreviewData(textPreview(ext, await resp.text()));
      }
    } catch {
      if (refusal?.dialog) setPreviewData(null); else setPreviewData({ type: 'error', message: resp?.ok ? `go/inspire could not preview ${fileName}: the file could not be read.` : await fileProblemText('preview', fileName, resp) });
    }
    setPreviewLoading(false);
  }, [previewFile, previewFrom, previewData, artifactHeaders]);

  // Find generation path from selected session
  const selectedSession = sessions.find(s => String(s.session_id) === String(selectedSessionId));
  const canManage = canManageApp || selectedSession?.mayRename === true; // D-C52-20 (REQ-023): the session's launcher may rename its use cases
  const generationPath = generationFolder({
    generationPath: selectedSession?.generation_path || selectedSession?.widget_values?.generation_path || runPath,
    notebookPath: settings?.notebookPath || '',
    businessName: runBusiness(selectedSession),
  });

  /** Run heading: the catalog title the agent wrote (`results.title`), else “{business} Use Cases Catalog”. */
  const resultsPageTitle = (() => {
    if (!results) return null;
    if (typeof results.title === 'string' && results.title.trim()) {
      const cleaned = displayCleanText(results.title);
      return cleaned || 'Use Cases Catalog';
    }
    const biz = runBusiness(selectedSession);
    const b = biz ? displayCleanText(biz) : '';
    if (b) return `${b} Use Cases Catalog`;
    return 'Use Cases Catalog';
  })();
  const summaryParagraphs = executiveSummaryOf(results);
  // REQ-811: the Overview tells the labelled story the documents tell (REQ-808), from the use cases, their values and the agent's summary.
  const execParas = useMemo(() => (view === 'overview' && summaryParagraphs.length && builtUseCases.length ? // REQ-806: the full document model of every use case is built only where the Overview shows it, never before the first paint of another view
     execSummaryParas(buildDocModel({ businessName: runBusiness(selectedSession), useCases: builtUseCases, values: docValuesOf({ byId: calculated.byId, totals: valueTotals }), summary: summaryParagraphs }), { runTotal: runValueTotal(valueTotals) }) : summaryParagraphs), [view, results, builtUseCases, calculated.byId, valueTotals, selectedSession]); // eslint-disable-line react-hooks/exhaustive-deps
  const domainsSummary = typeof results?.domains_summary === 'string' ? results.domains_summary.trim() : '';

  // Auto-load artifacts to discover notebook paths and document previews (server PAT counts as auth)
  useEffect(() => {
    if (!generationPath) return;
    if (!showcase && !token && !serverEnvHasPat) return;
    const k = `${selectedSessionId}|${generationPath}`;
    if (lastArtifactsLoadKeyRef.current === k) return;
    lastArtifactsLoadKeyRef.current = k;
    setArtifactTree({});
    setAllNotebookFiles([]);
    console.log('[go/inspire] Auto-loading artifacts from:', generationPath);
    loadArtifacts(generationPath);
  }, [generationPath, selectedSessionId, token, serverEnvHasPat, loadArtifacts, showcase]);

  // C24 (RC7-B-13, REQ-121): a finished run with no strategy PDF listed gets one, built here and saved once into its Assets folder.
  const strategyDoc = useStrategyDocument({
    enabled: !showcase && mayEdit && Boolean(selectedSessionId) && valueTotals != null, session: selectedSession, sessionId: selectedSessionId, folder: generationPath,
    useCases: builtUseCases, values: docValuesOf({ byId: calculated.byId, totals: valueTotals }), businessName: runBusiness(selectedSession), summary: summaryParagraphs, foundations: foundationsList,
    rootFiles: artifactsLoading ? null : artifactsRootFiles, tree: artifactTree, post: apiPostJson, inspireDatabase: inspireDb, warehouseId,
    onSaved: () => loadArtifacts(generationPath, { shallow: true }),
  });
  // RC7W-W3-05: count, meets the bar and high priority come from the server's one figures function, the one the Start card reads.
  const figures = useValueRead(apiFetch, selectedSessionId && inspireDb && warehouseId ? `/api/inspire/run-figures?${valueQuery(inspireDb, warehouseId, { session_id: String(selectedSessionId) })}` : '', implementRefresh);
  const serverFigures = figures && Number.isFinite(Number(figures.total)) ? figures : null;
  const highPriorityCount = serverFigures?.high ?? computeHighPriorityCount(builtUseCases);
  const hasMvpData = !!(selectedSessionId && inspireDb && warehouseId);
  const canImplement = !showcase && hasMvpData && !isProgressive;
  const selectedFigures = selectedSessionId ? portfolio?.sessions?.[String(selectedSessionId)] || null : null;
  const startImplement = (uc) => { setImplementFocus(null); setImplementUc(uc); };
  const changeRun = () => {
    setResults(null);
    setUsecases(null);
    setError('');
    setExpandedUseCase(null);
    setSelectedSessionId(null);
    setIsProgressive(false);
  };
  const valuedStatuses = ['calculated', 'estimated', 'measured'];
  // c35 (REQ-766): every count on this page comes from this one list-based helper, so the header, Overview, footnote and effort saved agree.
  const listCounts = runCountsOf(builtUseCases, { archived: isArchivedUc, mvpState: mvpStateOf, mvpsLoaded: !hasMvpData || implementView.loaded,
    // REQ-1552: the header counts a use case the running value run has finished at once; the server totals refetch behind it, so the box never trails the bar.
    valued: (uc) => runDoneIds.has(String(trackingIdOf(uc))) || valuedStatuses.includes(valueTotals?.use_cases?.[trackingIdOf(uc)]?.status) });
  const qualityBarCounts = serverFigures && serverFigures.meets != null ? { ...listCounts, useCases: serverFigures.total, found: serverFigures.total, meets: serverFigures.meets,
    below: serverFigures.below, notWorkedOut: Math.max(0, serverFigures.total - listCounts.valued) } : listCounts;
  const runMvpsLive = mvpsLiveCount(builtUseCases.filter((uc) => !isArchivedUc(uc)).map(mvpStateOf), !hasMvpData || implementView.loaded) ?? '…'; // the Overview tiles count the same states
  const runOutcome = runOutcomeOf(results, qualityBarCounts.found > 0 ? qualityBarCounts : null); // the list on screen is the one source; the stored bar stands in while it loads
  const [waitingTyped, setWaitingTyped] = useState(null); // C36-W8-02
  useEffect(() => {
    setWaitingTyped(null);
    if (!selectedSessionId || !hasMvpData) return;
    readMatch(apiFetch, { inspire_database: inspireDb, warehouse_id: warehouseId, session_id: String(selectedSessionId) }).then((m) => setWaitingTyped(matchWaiting(m)), () => {});
  }, [selectedSessionId, inspireDb, warehouseId]); // eslint-disable-line react-hooks/exhaustive-deps
  const noneMeetsBar = qualityBarCounts.found > 0 && qualityBarCounts.meets === 0;
  const runDocs = builtUseCases.filter((uc) => !isArchivedUc(uc) && (uc.docs_generated_at || docsMadeIds.has(trackingIdOf(uc)))).length; // REQ-633: the run's documents, not a fixed 1
  const feedbackCurrentFor = (uc) => (uc?._v130?.useCaseKey ? feedbackLatest[uc._v130.useCaseKey] : undefined);
  const detailPropsFor = (uc) => {
    const key = uc?._v130?.useCaseKey;
    return {
      resolveTable,
      databricksHost,
      allNotebookFiles,
      knownPriorities: bizPriorities,
      strategy,
      foundationsById,
      feedbackAvailable: feedbackState.available,
      feedbackBusy: !!key && feedbackBusyKey === key,
      feedbackError: key && feedbackError.key === key ? feedbackError.message : '',
      feedbackNote: Boolean(key && feedbackError.key === key && feedbackError.note),
      feedbackReadOnly: Boolean(showcase),
      onFeedback: (status, reason) => submitFeedback(uc, uc._v130, status, reason),
    };
  };

  // The props the use case card takes; the reader shows the whole card, the rows take the parts they show.
  const cardPropsFor = (uc, idx) => {
    const favKey = favoriteKeyOf(uc);
    const tid = trackingIdOf(uc);
    return {
      uc,
      index: idx,
      tier: tierOfUc.get(uc) || '',
      isFavorite: !!(favKey && favorites[favKey]),
      onToggleFavorite: () => toggleFavorite(uc),
      onReadOnly: showcase ? () => refuseInDemo() : undefined,
      onRename: canManage && inspireDb && warehouseId && selectedSessionId ? (name) => (showcase ? Promise.reject(new Error(readOnlyReason(true))) : renameUseCase(uc, name)) : undefined,
      liveAppStale: liveAppRenameStale(implementLatestById[tid], nameOfUseCase(uc)) && cardAssetLinks(implementLatestById[tid], databricksHost).some((l) => l.id === 'app'),
      onUpdateLiveApp: inspireDb && warehouseId && selectedSessionId ? () => (showcase ? refuseInDemo() : updateLiveApp(uc)) : undefined,
      v130: uc._v130,
      feedbackCurrent: feedbackCurrentFor(uc),
      pendingKinds: pendingKindsFor(pendingArtifacts, tid, {
        docs: Boolean(uc.docs_generated_at) || docsMadeIds.has(tid),
        notebook: Boolean(uc.notebook_path),
        genie_instructions: Boolean(String(uc.genie_instruction || '').trim()),
      }),
      useCaseValue: runValue?.use_cases?.[tid] ?? null,
      estimate: estimates?.use_cases?.[tid] ?? null,
      yearly: calculated.byId[tid]?.yearly || measuredYearly?.use_cases?.[tid] || null,
      valueSummary: valueTotals?.use_cases?.[tid] ?? null,
      valueReview: calculated.byId[tid]?.answers?.plan?.review || null,
      canCalculate: Boolean(runValueUrl && tid && !showcase),
      calculating: Boolean(tid && bulkWorking.has(tid)),
      valueWhy: (tid && bulkWhy[tid]) || '',
      valueRetry: tid && !bulkHere?.running && bulkHere?.rows.some((r) => r.id === tid && r.state === 'failed' && !r.final) ? () => startCalc([uc]) : null, // REQ-441: a failed row offers Retry
      onCalculate: () => openCalc(uc),
      onEdit: runValueUrl && tid && !showcase ? () => openCalc(uc) : undefined,
      onManual: runValueUrl && tid && !showcase ? (manual) => valuesForDialog.run(tid, tableOfUseCase(uc), { manual }) : undefined,
      onHistory: runValueUrl && tid && !showcase ? () => valuesForDialog.history(tid) : undefined,
      onSetRule: canImplement ? () => startImplement(uc) : undefined,
      implementStatus: tid ? implementState(implementLatestById[tid] || null, notebookStatus(uc, implementView.notebook_run)) : null,
      onImplement: canImplement ? () => startImplement(uc) : undefined,
      onOpenMvp: onOpenImplement && tid && selectedSessionId ? () => onOpenImplement(String(selectedSessionId), tid) : undefined,
      notebookUrl: workspaceNotebookUrl(databricksHost, uc.notebook_path || ''),
      assetLinks: tid ? cardAssetLinks(implementLatestById[tid] || null, databricksHost) : [],
      assetUseCaseId: tid || '',
      assetFlags: assetFlags && tid ? (assetFlags[tid] || {}) : null,
      isArchived: isArchivedUc(uc),
      onToggleArchive: selectedSessionId && archiveKeyOf(selectedSessionId, uc) ? () => toggleArchive(uc) : undefined,
      ...detailPropsFor(uc),
    };
  };
  // The Review rows are memoized (UseCaseRow), so each row gets handlers that stay the same between renders and call the newest ones.
  const rowAttrsOf = (uc) => ({ 'data-use-case-no': uc.No != null ? String(uc.No) : undefined, 'data-use-case-id': trackingIdOf(uc) || undefined });
  const rowPropsOf = (uc, idx, key) => {
    const tid = trackingIdOf(uc);
    return {
      ...cardPropsFor(uc, idx),
      rowAttrs: rowAttrsOf(uc),
      open: expandedUseCase === key,
      sharedCards,
      sessionId: selectedSessionId ? String(selectedSessionId) : '',
      onOpenCard: openSharedCard,
      onOpen: () => setExpandedUseCase(expandedUseCase === key ? null : key),
      selection: bulkOn && tid ? { checked: bulkPicked.has(tid), onChange: (on) => setBulkPick(tid, on) } : null,
      onGenerateDocs: tid && mayEdit ? () => setDocsUcs([uc]) : undefined,
      docsMade: Boolean(uc.docs_generated_at) || docsMadeIds.has(tid),
    };
  };
  const rowPropsRef = useRef(null);
  rowPropsRef.current = rowPropsOf;
  const rowHandlers = useRef(new Map()).current;
  const stableRowProps = (uc, idx, key) => {
    const rec = rowHandlers.get(key) || rowHandlers.set(key, { uc, idx, fns: {} }).get(key);
    rec.uc = uc; rec.idx = idx;
    const call = (name, pick) => (rec.fns[name] ||= (...args) => pick(rowPropsRef.current(rec.uc, rec.idx, key))?.(...args));
    const out = {};
    for (const [k, v] of Object.entries(rowPropsOf(uc, idx, key))) out[k] = typeof v === 'function' ? call(k, (p) => p[k]) : v;
    if (out.selection) out.selection = { checked: out.selection.checked, onChange: call('select', (p) => p.selection?.onChange) };
    return out;
  };
  // REQ-619 d: a row whose shown props are unchanged keeps its element, so a re-render with 600 rows does not rebuild them (dev builds pay for every element).
  const rowEls = useRef(new Map()).current;
  const rowElement = (key, props) => { const hit = rowEls.get(key); if (hit && rowPropsSame(hit.props, props)) return hit.el; const el = <UseCaseRow key={key} {...props} />; rowEls.set(key, { props, el }); return el; };
  // REQ-587 D587-2: a card merged into another names it and opens it; the names come from every card of the session, not only the filtered ones.
  const sharedCards = useMemo(() => builtUseCases.map((uc) => ({ id: trackingIdOf(uc), name: cardTitlesOfUseCase(uc).title })), [builtUseCases]);
  const openSharedCard = (id) => {
    const target = filteredUseCases.find((uc) => trackingIdOf(uc) === String(id));
    if (!target) return;
    setExpandedUseCase(cardKeys.get(target));
    requestAnimationFrame(() => document.querySelector(`[data-use-case-id="${String(id).replace(/"/g, '')}"]`)?.scrollIntoView?.({ block: 'center' }));
  };
  const readerIndex = expandedUseCase ? filteredUseCases.findIndex((uc) => cardKeys.get(uc) === expandedUseCase) : -1;
  // REQ-806 (W63): the first ROW_CHUNK rows are full, the rest are `light` rows (number and title). Once the list has been quiet for 1.5 s the others become full ROW_STEP at a time, one task each, so a 600 row list never holds the page for one long task and the opening click is answered first.
  const [rowLimit, setRowLimit] = useState(ROW_CHUNK);
  useEffect(() => {
    if (rowLimit >= filteredUseCases.length) return undefined;
    // REQ-619 d: each step is a transition, so a click, a scroll or a filter is answered between steps instead of after them.
    const timer = setTimeout(() => startTransition(() => setRowLimit((n) => n + ROW_STEP)), rowLimit === ROW_CHUNK ? 1500 : 0);
    return () => clearTimeout(timer);
  }, [rowLimit, filteredUseCases.length]);
  // REQ-619: a new filter, search or sort starts the full rows over at one chunk; rowLimit alone stays at 600 and mounted every matching row in one 1.1 s+ task.
  const listSig = filteredUseCases.map((uc) => cardKeys.get(uc)).join('|');
  const [seenSig, setSeenSig] = useState(listSig);
  if (seenSig !== listSig) { setSeenSig(listSig); setRowLimit(ROW_CHUNK); }
  const fullRows = Math.max(rowLimit, readerIndex + 1);
  // REQ-806: rows past the full ones come in memoized chunks of ROW_STEP light rows, so a render of a 600 row list rebuilds no element of them.
  const lightChunks = useRef(new Map()).current;
  const openLight = useCallback((key) => setExpandedUseCase((k) => (k === key ? null : key)), []);
  const listRows = (ucs) => {
    const out = []; let run = [];
    const flush = () => {
      if (!run.length) return;
      const id = run[0].rowAttrs['data-row-key'];
      const hit = lightChunks.get(id);
      const same = hit && hit.length === run.length && hit.every((r, i) => r.uc === run[i].uc && r.index === run[i].index);
      if (!same) lightChunks.set(id, run);
      out.push(<LightRows key={`light:${id}`} rows={same ? hit : run} onOpen={openLight} />);
      run = [];
    };
    ucs.forEach((uc, idx) => {
      const key = cardKeys.get(uc);
      if (idx >= fullRows) { if ((idx - ROW_CHUNK) % ROW_STEP === 0) flush(); run.push({ uc, index: idx, rowAttrs: { ...rowAttrsOf(uc), 'data-row-key': key } }); return; }
      flush();
      out.push(rowElement(key, stableRowProps(uc, idx, key)));
    });
    flush();
    return out;
  };

  return (
    <div
      className={`${
        embedded
          ? 'px-4 py-4'
          : results
            ? 'w-full px-0 py-2 sm:py-3'
            : `${FRAME} py-8`
      }${readerIndex >= 0 ? ' lg:pe-[min(40rem,94vw)]' : ''}`}
    >
      {/* Page header — tighter when results are shown so executive summary stays above the fold */}
      {!embedded && (
        <UiPageHeader
          icon={BarChart3}
          title="Review"
          subtitle={results ? undefined : 'Read the use cases go/inspire found for your business.'}
          className={results ? 'mb-3' : 'mb-8'}
        />
      )}
      {!embedded && (notice || linkNote) && (
        <div className="mb-3 space-y-2">
          {notice && <p role="note" data-review-left-demo="" className="text-[12px] text-text-secondary">{notice}</p>}
          {linkNote && <p role="alert" data-review-link-note="" className="rounded-lg border border-warning/30 bg-warning-bg px-3 py-2 text-[12px] font-medium text-warning-fg">{linkNote}</p>}
        </div>
      )}
      {(embedded || !results) && (valueTotals?.run?.totals?.length > 0 || anyValued(valueTotals?.use_cases)) && <ValueDisclaimer className="mb-3" />}
      {/* c33 (REQ-578, REQ-579): the per-piece review and Accept of a Match session; lane C owns the component. */}
      {!embedded && !showcase && selectedSessionId && <MatchResultsPanel settings={settings} sessionId={String(selectedSessionId)} apiFetch={apiFetch} />}
      {!embedded && results && (
        <RunHeader tabs={<ResultsTabs view={view} onView={showView} useCaseCount={archiveCounts.active} className="justify-start" />} title={resultsPageTitle} business={runBusiness(selectedSession) || displayCleanText(results.business_name) || 'No business name'}
          dateText={runDate(selectedSession) ? `${selectedSession?.completed_on ? 'Completed' : 'Started'} ${formatSessionDate(runDate(selectedSession))}` : ''}
          badge={<LatestRunBadge session={selectedSession} latest={String(selectedSessionId) === latestId} />} onChangeRun={changeRun} sessionId={selectedSessionId} session={selectedSession} settings={settings}
          stats={[['Avg go/inspire score', avgInspireScore == null ? '-' : avgInspireScore.toFixed(1), 'score'], waitingTyped ? ['Use cases', `${waitingTyped} waiting for Accept`] : ['Value calculated', `${qualityBarCounts.valued} of ${archiveCounts.active}`], ['MVPs live', runMvpsLive]]}
          value={valueTotals?.run ? (valueTotals.run_value || valueTotals.run) : null} counts={consultantCounts({ useCases: qualityBarCounts.useCases, mvpsLive: qualityBarCounts.mvpsLive, docs: runDocs })} />
      )}
      {embedded && filteredUseCases.length > 0 && (
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 size={20} className="text-db-red-fg shrink-0" strokeWidth={1.75} aria-hidden />
          <span className="text-sm font-bold text-text-primary">
            {builtUseCases.length} Use Cases Generated
          </span>
          <span className="text-xs text-text-tertiary">
            across {domains.length} domain{domains.length !== 1 ? 's' : ''}
          </span>
        </div>
      )}

      {/* Error */}
      {!embedded && !sessionsLoading && sessionsError && (
        <div className="bg-surface border border-error/20 rounded-xl p-6 mb-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-error/10 flex items-center justify-center shrink-0">
              <AlertCircle size={20} className="text-error-fg" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-text-primary mb-1">Could not load the runs</p>
              <PlainMessage text={sessionsError} className="text-xs text-text-secondary mb-3" />
              <button data-variant="secondary" onClick={() => { setResults(null); setSelectedSessionId(null); handleLoadSessions(false); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-db-red-fg bg-db-red-50 border border-db-red/20 rounded-lg hover:bg-db-red/10 transition-smooth">
                <RefreshCw size={14} /> Retry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ Loading / Empty state — sessions auto-load from settings ═══ */}
      {!embedded && !results && (!loading || sessionsLoading) && (
        <div className="mb-6">
          {/* Loading sessions — animated pipeline illustration */}
          {sessionsLoading && (
            <div className="bg-surface border border-border rounded-xl p-10 text-center">
              <div className="flex items-center justify-center gap-3 mb-6">
                {['Connecting', 'Scanning', 'Loading'].map((step, i) => (
                  <div key={step} className="flex items-center gap-3">
                    <div className="flex flex-col items-center gap-2">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center animate-pulse"
                        style={{ backgroundColor: 'var(--color-db-red-50)', animationDelay: `${i * 400}ms` }}
                      >
                        {i === 0 && <Database size={20} className="text-db-red-fg" />}
                        {i === 1 && <Search size={20} className="text-db-red-fg" />}
                        {i === 2 && <FileText size={20} className="text-db-red-fg" />}
                      </div>
                      <span className="text-caption font-medium text-text-tertiary">{step}</span>
                    </div>
                    {i < 2 && (
                      <div className="w-8 h-px bg-border relative overflow-hidden mb-5">
                        <div className="absolute inset-y-0 start-0 w-1/2 bg-db-red/40 animate-[shimmer_1.5s_ease-in-out_infinite]" style={{ animationDelay: `${i * 500}ms` }} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <BusyNote className="flex flex-col items-center text-sm font-medium text-text-primary" text="Fetching your go/inspire runs" />
              <p className="text-xs text-text-tertiary mt-1.5">{sessionsSlow ? 'Connecting to your workspace...' : 'Loading your runs...'}</p>
            </div>
          )}

          {/* No sessions found */}
          {!sessionsLoading && sessions.length === 0 && !sessionsError && (
            <div className="bg-surface border border-border rounded-xl p-10 text-center">
              <div className="w-14 h-14 rounded-2xl bg-bg-subtle flex items-center justify-center mx-auto mb-4">
                <FileText size={24} className="text-text-tertiary" />
              </div>
              <p className="text-sm font-semibold text-text-primary">No review yet</p>
              <p className="text-xs text-text-tertiary mt-1.5 max-w-xs mx-auto">
                Start a discovery to point go/inspire at your catalog and find use cases in your data.
              </p>
              {onStart && <Button onClick={onStart} className="mt-4 min-h-6">Start New Discovery</Button>}
            </div>
          )}

            {/* Session list (button-style) */}
            {sessions.length > 0 && (
              <>
              {allTotals?.all && <AllRunsValuePanel reply={allTotals} total={sessions.length} />}
              <div className="space-y-2" role="group" aria-label="Runs">
                <h2 className="text-xs font-semibold text-text-secondary uppercase tracking-[0.18em]">
                  Runs ({sessions.length})
                </h2>
                <p data-run-counts-line="" className="text-caption text-text-secondary">{sessionCountsLine(sessions, Date.now())}</p>
                {runsNewestFirst(sessions).map((s) => {
                  const selected =
                    String(selectedSessionId) === String(s.session_id);
                  const isFailed = sessionFailed(s);
                  const isDone = sessionFinished(s);
                  const figures = runFigureParts(runFiguresOf(s, portfolio));
                  return (
                    <div
                      key={s.session_id}
                      data-run={String(s.session_id)}
                      className={`
                        relative w-full text-start p-3.5 rounded-lg border transition-smooth flex items-center justify-between gap-3
                        ${
                          selected
                            ? 'bg-db-red-50 border-db-red/20 glow-active'
                            : 'bg-surface border-border hover:border-border-strong glow-hover'
                        }
                      `}
                    >
                      <div className="min-w-0">
                        {/* REQ-594m: the run button holds no other control; the value line (with its info button) sits beside it, over the stretched button. */}
                        <button data-variant="secondary" type="button" onClick={() => { setSelectedSessionId(s.session_id); loadResults(s.session_id, s); }}
                          className="block w-full text-start before:absolute before:inset-0 before:rounded-lg before:content-['']">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-text-primary">
                            {runBusiness(s) || 'Session'}
                          </span>
                          <LatestRunBadge session={s} latest={String(s.session_id) === latestId} />
                        </span>
                        <div className="text-caption text-text-secondary flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1">
                          <span className="flex items-center gap-1">
                            <Calendar size={14} aria-hidden />{' '}
                            {formatSessionDate(runDate(s))}
                          </span>
                          {figures.length > 0 && <span data-run-figures="">{figures.join(' · ')}</span>}
                        </div>
                        </button>
                        {allTotals && <div className="pointer-events-none relative z-10 [&_[data-value-info]]:pointer-events-auto"><RunValueLine value={runValueOf(s.session_id)} className="mt-2" plain /></div>}
                      </div>
                      <span
                        className={`text-caption px-2.5 py-1 rounded-full font-semibold border tabular-nums ${
                          isFailed
                            ? 'bg-error-bg text-error-fg border-error/20'
                            : isDone
                            ? 'bg-success-bg text-success-fg border-success/20'
                            : 'bg-warning-bg text-warning-fg border-warning/20'
                        }`}
                      >
                        {isFailed
                          ? `Failed at ${Math.round(s.completed_percent)}%`
                          : isDone
                          ? 'Complete'
                          : `${Math.round(s.completed_percent)}% · Preview`}
                      </span>
                    </div>
                  );
                })}
              </div>
              </>
            )}
        </div>
      )}

      {/* Loading results — skeleton with progress message */}
      {loading && (
        <div className="space-y-6">
          {/* Loading header */}
          <div className="flex items-center gap-3 px-1">
            <div className="w-8 h-8 rounded-lg bg-db-red/10 flex items-center justify-center">
              <Loader2 size={16} className="animate-spin text-db-red-fg" />
            </div>
            <div>
              <p className="text-sm font-semibold text-text-primary">Loading your use cases and scores.</p>
            </div>
          </div>

          {/* Skeleton KPI cards */}
          <SkeletonStats count={3} />

          {/* Skeleton charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-border p-5 space-y-3">
              <div className="skeleton h-3 w-32 rounded" />
              <div className="skeleton rounded-lg h-[220px]" />
            </div>
            <div className="rounded-xl border border-border p-5 space-y-3">
              <div className="skeleton h-3 w-40 rounded" />
              <div className="skeleton rounded-lg h-[220px]" />
            </div>
          </div>

          {/* Skeleton use case cards */}
          <div className="space-y-3">
            {[1, 2, 3, 4].map(i => <SkeletonCard key={i} />)}
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div data-results-error="" data-tone={error === RESULTS_PENDING_TEXT ? 'info' : 'error'} className={`flex items-center gap-2 p-3 border rounded-lg mb-6 ${error === RESULTS_PENDING_TEXT ? 'bg-bg-subtle border-border' : 'bg-error-bg border-error/20'}`}>
          {error === RESULTS_PENDING_TEXT ? <Loader2 size={14} className="text-text-tertiary shrink-0 animate-spin" /> : <AlertCircle size={14} className="text-error-fg shrink-0" />}
          <PlainMessage text={error} as="span" className={`text-sm ${error === RESULTS_PENDING_TEXT ? 'text-text-secondary' : 'text-error-fg'}`} />
        </div>
      )}

      {/* ═══ Results content ═══ */}
      {results && (
        <>
          {/* Progressive results banner */}
          {isProgressive && (
            <div className="flex items-center gap-3 p-3 bg-warning-bg border border-warning/20 rounded-lg mb-3">
              <Loader2 size={14} className="animate-spin text-warning-fg shrink-0" />
              <div className="flex-1">
                <span className="text-sm font-semibold text-warning-fg">Live Preview</span>
                <span className="text-xs text-text-primary ms-2">
                  <span data-testid="live-use-case-count">{liveCountText(builtUseCases.length)}</span>, the same count as Monitor.
                  The final catalog keeps the ones that pass every check. Results will be enriched as the pipeline progresses. {START_MVP_LABEL} opens on each use case once the run has saved it.
                </span>
              </div>
              <button data-variant="secondary"
                onClick={() => loadResults(selectedSessionId)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-warning-fg border border-warning/30 rounded-md hover:bg-warning/10 transition-smooth"
              >
                <RefreshCw size={14} />
                Refresh
              </button>
            </div>
          )}





          {/* ═══ Two-Column: sticky sidebar rail; use-case list scrolls independently in the right column ═══ */}
          <div data-browse={view === 'usecases' ? '' : undefined} className={`grid grid-cols-1 gap-5 min-h-0 ${view === 'usecases' ? 'md:grid-cols-[14rem_minmax(0,1fr)]' : ''}`}>
            {/* ── Left Sidebar: stays fixed in viewport while the card list scrolls (sticky + max height) ── */}
            <ResultsNav view={view} onView={showView} useCaseCount={archiveCounts.active} tabsInHeader={!embedded && !!results}
              stickyClass={embedded ? 'top-4 md:max-h-[min(32rem,72vh)]' : 'top-20 md:max-h-[calc(100dvh-5rem)]'}>
              <div className="flex shrink-0 flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
                <button data-variant="secondary"
                  type="button"
                  onClick={() => setDomainPanelOpen((o) => !o)}
                  aria-expanded={domainPanelOpen}
                  className="flex w-full shrink-0 items-start gap-2 border-b border-border bg-linear-to-b from-db-red-50 to-surface px-3 py-3 text-start transition-smooth hover:from-db-red-50/80"
                >
                  <ChevronRight
                    size={14}
                    className={`mt-0.5 shrink-0 text-text-tertiary transition-transform duration-200 ${domainPanelOpen ? 'rotate-90' : ''}`}
                  />
                  <Layers size={14} className="mt-0.5 shrink-0 text-db-red-fg" />
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-bold text-text-primary">Domains</span>
                    <p className="text-caption text-text-tertiary mt-0.5">
                      {domains.length} domain{domains.length !== 1 ? 's' : ''}
                    </p>
                    {!domainPanelOpen && (filterDomain !== 'all' || filterSubdomain !== 'all') && (
                      <p
                        className="mt-1 truncate text-caption font-medium text-db-red-fg"
                        title={filterSubdomain !== 'all' ? `${filterDomain} › ${filterSubdomain}` : filterDomain}
                      >
                        Filter:{' '}
                        <bdi>{filterDomain}</bdi>
                        {filterSubdomain !== 'all' && <> › <bdi>{filterSubdomain}</bdi></>}
                      </p>
                    )}
                  </div>
                </button>

                {/* Domain list — shown when panel expanded */}
                {domainPanelOpen && (
                <div className="p-1.5 space-y-0.5">
                  {/* All domains */}
                  <button data-variant="secondary"
                    onClick={() => setFilterDomain('all')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-start transition-smooth ${
                      filterDomain === 'all'
                        ? 'bg-db-red-50 border border-db-red/20'
                        : 'hover:bg-bg-subtle border border-transparent'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      filterDomain === 'all' ? 'bg-db-red/10' : 'bg-bg-subtle'
                    }`}>
                      <Layers size={14} className={filterDomain === 'all' ? 'text-db-red-fg' : 'text-text-tertiary'} />
                    </div>
                    <span className={`text-caption font-semibold flex-1 ${
                      filterDomain === 'all' ? 'text-db-red-fg' : 'text-text-primary'
                    }`}>
                      All Domains
                    </span>
                  </button>

                  {/* Individual domains with expandable subdomains */}
                  {domains.map((d) => {
                    const count = domainCounts[d] || 0;
                    const active = filterDomain === d;
                    const highPriCount = builtUseCases.filter(
                      (uc) => uc._domain === d && isHighPriority(uc)
                    ).length;
                    const subs = subdomainsByDomain[d] || {};
                    const hasSubs = Object.keys(subs).length > 0;

                    return (
                      <div key={d}>
                        <div className="flex items-center">
                          <button data-variant="secondary"
                            onClick={() => { setFilterDomain(active ? 'all' : d); setFilterSubdomain('all'); }}
                            className={`flex-1 flex items-start gap-2 px-2 py-2 rounded-lg text-start transition-smooth ${
                              active
                                ? 'bg-db-red-50 border border-db-red/20'
                                : 'hover:bg-bg-subtle border border-transparent'
                            }`}
                          >
                            <div data-domain-tile={d} className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                              active ? 'bg-db-red/10' : 'bg-bg-subtle'
                            }`}>
                              <DomainIcon domain={d} className={active ? 'text-db-red-fg' : 'text-text-tertiary'} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <span dir="auto" className={`text-caption font-semibold block truncate ${
                                active ? 'text-db-red-fg' : 'text-text-primary'
                              }`}>
                                {d}
                              </span>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-caption text-text-tertiary font-mono tabular-nums">{count} use case{count !== 1 ? 's' : ''}</span>
                                {highPriCount > 0 && (
                                  <span className="text-caption text-db-red-fg font-medium">{highPriCount} high pri</span>
                                )}
                              </div>
                            </div>
                          </button>
                        </div>
                        {/* Subdomain list: opens under the chosen domain (no separate toggle; REQ-510 L5 24 controls cap) */}
                        {active && hasSubs && (
                          <div className="ms-7 mt-0.5 space-y-0.5">
                            {Object.entries(subs).map(([sd, sdCount]) => {
                              const sdActive = filterSubdomain === sd && filterDomain === d;
                              return (
                                <button data-variant="secondary"
                                  key={sd}
                                  onClick={() => {
                                    setFilterDomain(d);
                                    setFilterSubdomain(sdActive ? 'all' : sd);
                                  }}
                                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-start transition-smooth ${
                                    sdActive
                                      ? 'bg-db-red-50/70 text-db-red-fg'
                                      : 'text-text-secondary hover:bg-bg-subtle'
                                  }`}
                                >
                                  <span dir="auto" className={`text-caption font-medium truncate flex-1 ${sdActive ? 'text-db-red-fg' : ''}`}>{sd}</span>
                                  <span className={`text-caption font-mono ${sdActive ? 'text-db-red-fg' : 'text-text-tertiary'}`}>{sdCount}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                )}
              </div>

              {levelFilters.map(({ level, options }) => (
                <SidebarFilterPanel
                  key={`level-${level}`}
                  title={level}
                  subtitle={`${options.filter((o) => o.value !== NOT_ALIGNED_FILTER && o.count > 0).length} in use \u00b7 your strategy`}
                  icon={Compass}
                  open={!!levelPanelOpen[level]}
                  onToggle={() => setLevelPanelOpen((o) => ({ ...o, [level]: !o[level] }))}
                  allLabel="All use cases"
                  allCount={builtUseCases.length}
                  options={options}
                  value={filterLevels[level] || 'all'}
                  onChange={(value) => setFilterLevels((f) => {
                    const next = { ...f };
                    if (value === 'all') delete next[level];
                    else next[level] = value;
                    return next;
                  })}
                />
              ))}

              {kpiOptions.length > 0 && (
                <SidebarFilterPanel
                  title="KPIs"
                  subtitle={`${kpiOptions.filter((o) => o.origin === KPI_FROM_STRATEGY).length} from your strategy \u00b7 ${kpiOptions.filter((o) => o.origin !== KPI_FROM_STRATEGY).length} proposed`}
                  icon={Target}
                  open={kpiPanelOpen}
                  onToggle={() => setKpiPanelOpen((o) => !o)}
                  allLabel="All KPIs"
                  allCount={builtUseCases.filter((uc) => uc?._v130?.kpis?.length).length}
                  options={kpiOptions}
                  value={filterKpi}
                  onChange={setFilterKpi}
                />
              )}

              {levelFilters.length === 0 && strategyOptions.length > 0 && (
                <SidebarFilterPanel
                  title="Strategy"
                  subtitle={`${strategyFilter.withData - strategyFilter.notAligned} tied to a goal \u00b7 ${strategyFilter.notAligned} not tied`}
                  icon={Compass}
                  open={strategyPanelOpen}
                  onToggle={() => setStrategyPanelOpen((o) => !o)}
                  allLabel="All use cases"
                  allCount={builtUseCases.length}
                  options={strategyOptions}
                  value={filterStrategy}
                  onChange={setFilterStrategy}
                />
              )}

              {bizPriorityOptions.length > 0 && (
                <SidebarFilterPanel
                  title="Business priorities"
                  subtitle={`${bizPriorityOptions.length} of ${bizPriorities.length} priorities in use`}
                  icon={Flag}
                  open={bizPriorityPanelOpen}
                  onToggle={() => setBizPriorityPanelOpen((o) => !o)}
                  allLabel="All priorities"
                  allCount={bizPriorityUseCases}
                  options={bizPriorityOptions}
                  value={filterBizPriority}
                  onChange={setFilterBizPriority}
                />
              )}

              {beneficiaries.length > 0 && (
                <SidebarFilterPanel
                  title="Beneficiaries"
                  subtitle={`${beneficiaries.length} role${beneficiaries.length !== 1 ? 's' : ''} \u00b7 who benefits`}
                  icon={Users}
                  open={beneficiaryPanelOpen}
                  onToggle={() => setBeneficiaryPanelOpen((o) => !o)}
                  allLabel="All beneficiaries"
                  allCount={builtUseCases.filter((uc) => beneficiaryFromUc(uc)).length}
                  options={beneficiaries.map((b) => ({ value: b, label: b, count: beneficiaryCounts[b] || 0 }))}
                  value={filterBeneficiary}
                  onChange={setFilterBeneficiary}
                />
              )}

              {sponsors.length > 0 && (
                <SidebarFilterPanel
                  title="Sponsors"
                  subtitle={`${sponsors.length} sponsor${sponsors.length !== 1 ? 's' : ''} \u00b7 executive / owner`}
                  icon={Crown}
                  open={sponsorPanelOpen}
                  onToggle={() => setSponsorPanelOpen((o) => !o)}
                  allLabel="All sponsors"
                  allCount={builtUseCases.filter((uc) => sponsorFromUc(uc)).length}
                  options={sponsors.map((sp) => ({ value: sp, label: sp, count: sponsorCounts[sp] || 0 }))}
                  value={filterSponsor}
                  onChange={setFilterSponsor}
                />
              )}
            </ResultsNav>

            {/* ── Right Panel: filters stay put; use case cards scroll in a bounded pane ── */}
            {view === 'usecases' && (
            <div {...resultsPanel('usecases', view)} className="tab-panel-enter flex min-h-0 min-w-0 flex-1 flex-col gap-0">
              {/* Filter toolbar */}
              <div className="mb-4 shrink-0 bg-surface border border-border/70 rounded-xl shadow-elevated overflow-hidden">
                <div className="flex items-center gap-3 px-4 py-3 flex-wrap">
                  {/* Search */}
                  <div className="relative min-w-[14rem] max-w-xl flex-1">
                    <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
                    <input dir="auto"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search use cases..."
                      aria-label="Search use cases"
                      className="w-full ps-9 pe-3 py-1.5 text-xs border border-border rounded-lg bg-bg text-text-primary placeholder:text-text-tertiary focus:border-db-red/30 transition-smooth"
                    />
                  </div>

                  {/* REQ-608: 5 or fewer choices (All plus up to 4 types) are visible chips, never a hidden select. */}
                  {types.length > 0 && types.length < 5 && (
                    <div className="flex items-center gap-1" role="group" aria-label="Type">
                      {['all', ...types].map((t) => {
                        const active = filterType === t;
                        return (
                          <button data-variant="secondary" dir="auto" key={t} type="button" data-type-filter={t} aria-pressed={active}
                            onClick={() => setFilterType(t)}
                            className={`inline-flex min-h-14 flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-lg text-caption font-medium transition-smooth border ${
                              active ? 'border-db-red/30 bg-db-red-50 text-db-red-fg' : 'border-transparent text-text-secondary hover:bg-bg-subtle'
                            }`}
                          >
                            {(() => { const Icon = TYPE_ICONS[t] || LayoutGrid; return <Icon size={14} aria-hidden="true" />; })()}
                            {t === 'all' ? 'All Types' : t}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {types.length >= 5 && (
                    <select
                      aria-label="Type"
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                      className="px-2 py-1.5 text-caption border border-border rounded-lg bg-bg text-text-primary focus:border-db-red/30 transition-smooth"
                    >
                      <option value="all">All Types</option>
                      {types.map((t) => (
                        <option dir="auto" key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  )}

                  {/* REQ-658, REQ-814: the tier pills (Invest, Plan, Explore, Investigate) are a primary filter, inline; they replace the Ultra High .. Low pills. */}
                  {builtUseCases.length > 0 && (
                    <div className="flex items-center gap-1" role="group" aria-label="Tier">
                      {[...TIERS].reverse().map((p) => {
                        const active = filterPriority === p;
                        const cnt = builtUseCases.filter((uc) => tierOfUc.get(uc) === p).length;
                        return (
                          <button data-variant="secondary"
                            key={p}
                            data-tier-filter={p}
                            onClick={() => setFilterPriority(active ? 'all' : p)}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-caption font-medium transition-smooth border ${
                              active
                                ? 'border-db-red/30 bg-db-red-50 text-db-red-fg'
                                : 'border-transparent text-text-secondary hover:bg-bg-subtle'
                            }`}
                          >
                            {p}
                            <span className={`font-mono ${active ? 'text-db-red-fg' : 'text-text-tertiary'}`}>{cnt}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* RC11K3-K11-02: Active/Archived and Help me choose stay visible; only the advanced filters fold. */}
              <div role="group" aria-label="Show active or archived use cases" data-archive-views="" className="flex shrink-0 gap-1 rounded-xl border border-border bg-surface p-1 shadow-sm">
                {ARCHIVE_VIEWS.map((view) => (
                  <button data-variant="secondary"
                    key={view.id}
                    type="button"
                    onClick={() => setArchiveView(view.id)}
                    aria-pressed={archiveView === view.id}
                    data-archive-view={view.id}
                    className={`flex min-h-14 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-caption font-semibold transition-smooth ${
                      archiveView === view.id ? 'bg-db-red-50 text-db-red-fg border border-db-red/20' : 'text-text-secondary border border-transparent hover:bg-bg-subtle'
                    }`}
                  >
                    <view.icon size={14} />
                    {view.label}
                    {view.id !== 'active' && <span className="text-caption font-medium">{archiveCounts[view.id]}</span>}
                  </button>
                ))}
              </div>
                  <Button variant="secondary" size="sm" className="shrink-0" onClick={() => setHelpOpen(true)} disabled={builtUseCases.length < 2}>
                    <Sparkles size={14} />Help me choose
                  </Button>

                  {/* REQ-510 L5: the six advanced filters sit behind one More filters button. */}
                  <button data-variant="secondary" type="button" aria-expanded={moreFiltersOpen} aria-controls="review-more-filters" onClick={() => setMoreFiltersOpen((o) => !o)}
                    className="inline-flex items-center gap-1 px-2 py-1.5 text-caption font-medium border border-border rounded-lg bg-bg text-text-secondary hover:border-border-strong transition-smooth">
                    <Filter size={14} />Advanced
                  </button>
                  {moreFiltersOpen && (
                  <div id="review-more-filters" className="contents">
                  {/* Favorites toggle */}
                  <button data-variant="secondary"
                    type="button"
                    onClick={() => setShowFavoritesOnly(p => !p)}
                    aria-pressed={showFavoritesOnly}
                    aria-label={showFavoritesOnly ? 'Show all use cases' : 'Show favorites only'}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-smooth ${
                      showFavoritesOnly
                        ? 'bg-db-red-50 text-db-red-fg border-db-red/20'
                        : 'bg-bg text-text-secondary border-border hover:border-border-strong'
                    }`}
                    title={showFavoritesOnly ? 'Show all use cases' : 'Show favorites only'}
                  >
                    <Heart size={14} className={showFavoritesOnly ? 'fill-current' : ''} />
                    {favoriteCount(favorites) > 0 && (
                      <span className="text-caption">{favoriteCount(favorites)}</span>
                    )}
                  </button>

                  {/* REQ-510 L5, REQ-538: Best of Best and the priority pills fold under More filters to keep the Review header at 24 controls. */}
                  {starredCount > 0 && (
                    <button data-variant="secondary"
                      type="button"
                      onClick={() => setShowBestOfBestOnly(!showBestOfBestOnly)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-smooth ${
                        showBestOfBestOnly
                          ? 'bg-warning-bg text-warning-fg border-warning/35'
                          : 'bg-bg text-text-secondary border-border hover:border-border-strong'
                      }`}
                      title={showBestOfBestOnly ? 'Show all use cases' : 'Show Best of Best use cases only'}
                      aria-pressed={showBestOfBestOnly}
                    >
                      <Star size={14} className={showBestOfBestOnly ? 'fill-current' : ''} />
                      Best of Best
                      <span className="text-caption">{starredCount}</span>
                    </button>
                  )}

                  {/* Technique filter */}
                  {techniques.length > 0 && (
                    <select
                      aria-label="Technique"
                      value={filterTechnique}
                      onChange={(e) => setFilterTechnique(e.target.value)}
                      className="px-2 py-1.5 text-caption border border-border rounded-lg bg-bg text-text-primary focus:border-db-red/30 transition-smooth"
                    >
                      <option value="all">All Techniques</option>
                      {techniques.map((t) => (
                        <option dir="auto" key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  )}

                  {kindOptions.length > 0 && (
                    <select
                      aria-label="Kind"
                      value={filterKind}
                      onChange={(e) => setFilterKind(e.target.value)}
                      className="px-2 py-1.5 text-caption border border-border rounded-lg bg-bg text-text-primary focus:border-db-red/30 transition-smooth"
                    >
                      <option value="all">All Kinds</option>
                      {kindOptions.map((family) => (
                        <optgroup key={family.value} label={family.label}>
                          <option value={family.value}>{`All ${family.label} (${family.count})`}</option>
                          {family.kinds.map((k) => (
                            <option key={k.value} value={k.value}>{`${k.label} (${k.count})`}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  )}

                  {/* Quality filter */}
                  {qualities.length > 0 && (
                    <select
                      aria-label="Quality"
                      value={filterQuality}
                      onChange={(e) => setFilterQuality(e.target.value)}
                      className="px-2 py-1.5 text-caption border border-border rounded-lg bg-bg text-text-primary focus:border-db-red/30 transition-smooth"
                    >
                      <option value="all">All Quality</option>
                      {qualities.map((q) => (
                        <option dir="auto" key={q} value={q}>{q}</option>
                      ))}
                    </select>
                  )}

                  {/* Databricks AI instruction (has / no) */}
                  <select
                    aria-label="Databricks AI instruction"
                    value={filterHasGenie}
                    onChange={(e) => setFilterHasGenie(e.target.value)}
                    title="Filter by whether the use case has a Databricks AI instruction"
                    className="px-2 py-1.5 text-caption border border-border rounded-lg bg-bg text-text-primary focus:border-db-red/30 transition-smooth min-w-[10.5rem]"
                  >
                    <option value="all">Databricks AI instruction: Any</option>
                    <option value="yes">Databricks AI instruction: Yes</option>
                    <option value="no">Databricks AI instruction: No</option>
                  </select>

                  {qualityBarCounts.below > 0 && (
                    <select
                      data-testid="quality-bar-filter"
                      aria-label="Quality bar"
                      value={filterQualityBar}
                      onChange={(e) => setFilterQualityBar(e.target.value)}
                      title="Filter by whether the use case meets the quality bar"
                      className="px-2 py-1.5 text-caption border border-border rounded-lg bg-bg text-text-primary focus:border-db-red/30 transition-smooth min-w-[10.5rem]"
                    >
                      <option value="all">Quality bar: Any ({qualityBarCounts.found})</option>
                      <option value="meets">Meets the quality bar ({qualityBarCounts.meets})</option>
                      <option value="below">Below the quality bar ({qualityBarCounts.below})</option>
                    </select>
                  )}

                  <select
                    value={filterMvp}
                    onChange={(e) => setFilterMvp(e.target.value)}
                    aria-label="MVP"
                    title="Filter by the use case's MVP"
                    className="px-2 py-1.5 text-caption border border-border rounded-lg bg-bg text-text-primary focus:border-db-red/30 transition-smooth min-w-[9rem]"
                  >
                    {MVP_FILTERS.map((f) => (
                      <option key={f.id} value={f.id}>{f.label}</option>
                    ))}
                  </select>

                  <select
                    value={filterValue}
                    onChange={(e) => setFilterValue(e.target.value)}
                    aria-label="Value"
                    title="Filter by whether the value at stake is a reviewed calculation"
                    className="px-2 py-1.5 text-caption border border-border rounded-lg bg-bg text-text-primary focus:border-db-red/30 transition-smooth min-w-[9rem]"
                  >
                    <option value="all">Value: All</option>
                    <option value="calculated">{`Value: ${STATUS_LABELS.calculated}`}</option>
                    <option value="not_calculated">Value: Not reviewed</option>
                  </select>

                  {/* REQ-658: Download Excel lives on the Use cases tab, under More filters (24-control cap). */}
                  <button data-variant="secondary" type="button" onClick={async () => {
                    const { buildUseCasesXlsx } = await import('../lib/docgen/xlsxDoc.js');
                    const url = URL.createObjectURL(await buildUseCasesXlsx(allFilteredUseCases, docValuesOf({ totals: valueTotals }), '', null, 'xlsx', { appUrl: appBaseUrl(), sessionId: selectedSessionId }));
                    Object.assign(document.createElement('a'), { href: url, download: planFiles({ ...defaultDocOptions('English', 2), businessName: runBusiness(selectedSession) || results?.business_name || '', kinds: ['xlsx'], languages: ['English'] })[0].name }).click();
                    URL.revokeObjectURL(url);
                  }} className="inline-flex items-center gap-1 px-2 py-1.5 text-caption font-medium border border-border rounded-lg bg-bg text-text-secondary hover:border-border-strong transition-smooth">
                    <Download size={14} aria-hidden />Download Excel
                  </button>
                  <button data-variant="secondary" type="button" onClick={async () => {
                    const { buildUseCasesXlsx } = await import('../lib/docgen/xlsxDoc.js');
                    const url = URL.createObjectURL(await buildUseCasesXlsx(allFilteredUseCases, docValuesOf({ totals: valueTotals }), '', null, 'csv'));
                    Object.assign(document.createElement('a'), { href: url, download: planFiles({ ...defaultDocOptions('English', 2), businessName: runBusiness(selectedSession) || results?.business_name || '', kinds: ['xlsx'], languages: ['English'] })[0].name.replace(/\.xlsx$/, '.csv') }).click();
                    URL.revokeObjectURL(url);
                  }} className="inline-flex items-center gap-1 px-2 py-1.5 text-caption font-medium border border-border rounded-lg bg-bg text-text-secondary hover:border-border-strong transition-smooth">
                    <Download size={14} aria-hidden />Download CSV
                  </button>
                  </div>
                  )}

                  {hasActiveFilters && (
                    <button data-variant="secondary"
                      onClick={clearAllFilters}
                      className="text-caption text-db-red-fg hover:underline font-medium shrink-0"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Active filter chips */}
                {hasActiveFilters && (
                  <div className="px-4 py-2 bg-db-red-50/50 border-t border-border flex items-center gap-2 flex-wrap">
                    <Filter size={14} className="text-db-red-fg shrink-0" />
                    <span className="text-caption text-text-secondary">
                      <span className="font-semibold text-text-primary tabular-nums">{filteredUseCases.length}</span> of{' '}
                      <span className="font-semibold text-text-primary tabular-nums">{builtUseCases.length}</span> use cases
                    </span>
                    {filterDomain !== 'all' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        {filterDomain}
                        <button data-variant="secondary" onClick={() => { setFilterDomain('all'); setFilterSubdomain('all'); }} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                    {filterSubdomain !== 'all' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        Sub: {filterSubdomain}
                        <button data-variant="secondary" onClick={() => setFilterSubdomain('all')} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                    {filterPriority !== 'all' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        {filterPriority}
                        <button data-variant="secondary" onClick={() => setFilterPriority('all')} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                    {filterType !== 'all' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        {filterType}
                        <button data-variant="secondary" onClick={() => setFilterType('all')} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                    {filterTechnique !== 'all' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        {filterTechnique}
                        <button data-variant="secondary" onClick={() => setFilterTechnique('all')} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                    {filterKind !== 'all' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        {kindFilterLabel(filterKind, kindOptions)}
                        <button data-variant="secondary" onClick={() => setFilterKind('all')} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                    {filterQuality !== 'all' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        Q: {filterQuality}
                        <button data-variant="secondary" onClick={() => setFilterQuality('all')} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                    {filterQualityBar !== 'all' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        {filterQualityBar === 'meets' ? 'Meets the quality bar' : 'Below the quality bar'}
                        <button data-variant="secondary" type="button" onClick={() => setFilterQualityBar('all')} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                    {filterHasGenie !== 'all' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        Databricks AI instruction: {filterHasGenie === 'yes' ? 'Yes' : 'No'}
                        <button data-variant="secondary" type="button" onClick={() => setFilterHasGenie('all')} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                    {filterValue !== 'all' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        {filterValue === 'calculated' ? `Value: ${STATUS_LABELS.calculated}` : 'Value: Not reviewed'}
                        <button data-variant="secondary" type="button" aria-label="Clear the Value filter" onClick={() => setFilterValue('all')} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                    {filterMvp !== 'all' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        {MVP_FILTERS.find((f) => f.id === filterMvp)?.label}
                        <button data-variant="secondary" type="button" aria-label="Clear the MVP filter" onClick={() => setFilterMvp('all')} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                    {showFavoritesOnly && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        Favorites only
                        <button data-variant="secondary" type="button" aria-label="Show all use cases, not only favorites" onClick={() => setShowFavoritesOnly(false)} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                    {showBestOfBestOnly && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        Best of Best only
                        <button data-variant="secondary" type="button" aria-label="Show all use cases, not only Best of Best" onClick={() => setShowBestOfBestOnly(false)} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                    {searchQuery && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-db-red-50 text-db-red-fg text-caption font-medium border border-db-red/20">
                        "{searchQuery}"
                        <button data-variant="secondary" onClick={() => setSearchQuery('')} className="hover:text-db-red-fg">&times;</button>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {helpPicked && (
                <div data-help-banner="" className="mb-3 flex shrink-0 flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-surface px-4 py-2">
                  <span className="text-xs font-semibold text-text-primary">Picked for you: {helpPicked.keys.size} of {helpPicked.total}</span>
                  {helpPicked.chips.map((chip) => (
                    <span key={chip} dir="auto" className="rounded-full border border-db-red/20 bg-db-red-50 px-2 py-0.5 text-caption font-medium text-db-red-fg">{chip}</span>
                  ))}
                  <span className="ms-auto flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setHelpOpen(true)}>Start over</Button>
                    <Button variant="secondary" size="sm" onClick={() => setHelpPicked(null)}>Show all use cases</Button>
                  </span>
                </div>
              )}
              {helpOpen && (
                <HelpMeChoose useCases={builtUseCases.filter((uc) => !isArchivedUc(uc))} onClose={() => setHelpOpen(false)}
                  onDone={({ picked, total, chips }) => { setHelpPicked({ keys: new Set(picked.map(helpKeyOf)), total, chips }); setHelpOpen(false); }} />
              )}
              {uninstallAsk && <UninstallManyDialog ucs={uninstallAsk.map((uc) => ({ id: trackingIdOf(uc), name: nameOfUseCase(uc) }))} sessionId={String(selectedSessionId)} inspireDb={inspireDb} warehouseId={warehouseId}
                post={apiPostJson} onClose={() => setUninstallAsk(null)} onChanged={() => setImplementRefresh((n) => n + 1)} />}
              {calcAsk && <BulkCalculateDialog total={calcAsk.all.length} have={calcAsk.have.length} edited={calcAsk.edited} onCancel={() => setCalcAsk(null)}
                onStart={(all) => { startCalc(all ? calcAsk.all : calcAsk.none); setCalcAsk(null); }} />}
              {docsRun.run && <DocsRunProgress />}
              <ValueRunProgress sessionId={selectedSessionId} />
              {bulkOn && filteredUseCases.length > 0 && (
                <ValueBulkBar shown={filteredUseCases.filter((uc) => trackingIdOf(uc)).length} selected={bulkIds.length}
                  onGenerate={mayEdit ? () => setDocsUcs(pickedUseCases()) : null} allDocsMade={bulkIds.length > 0 && pickedUseCases().every((uc) => uc.docs_generated_at || docsMadeIds.has(trackingIdOf(uc)))} onBuild={canImplement ? () => startBuildQueue(pickedUseCases()) : null}
                  onUninstall={canImplement && mayEdit ? () => setUninstallAsk(pickedUseCases().filter((uc) => builtOnly([trackingIdOf(uc)], implementLatestById).length)) : null} uninstallCount={builtOnly(bulkIds, implementLatestById).length}
                  onCalculate={askCalc} calcBusy={bulkHere?.running ? `A value run is going: ${runProgress(bulkHere.rows).done} of ${runProgress(bulkHere.rows).total}` : ''}
                  onClear={() => setBulkPicked(new Set())}
                  onSelectAll={(on) => setBulkPicked(on ? new Set(filteredUseCases.map((uc) => trackingIdOf(uc)).filter(Boolean)) : new Set())} />
              )}

              {waitingBuild && <div className="fixed bottom-4 inset-x-4 z-50 mx-auto max-w-xl shadow-lg"><WaitingForAccess tables={waitingBuild.tables} onRetry={() => updateLiveApp(waitingBuild.uc).catch((err) => setError(err?.message || 'Could not update the live App.'))} /></div>}
              {demoRefusal && <DemoNote text={demoRefusal} />}

              {/* Use case cards — only this region scrolls; sidebar + filter bar stay visible */}
              <div
                className={`@container overflow-y-auto scroll-pt-10 pe-0.5 [-webkit-overflow-scrolling:touch] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-strong/70 [&::-webkit-scrollbar-track]:bg-transparent ${
                  embedded
                    ? 'h-[min(28rem,60vh)]'
                    : 'h-[min(calc(100dvh-12rem),56rem)]'
                }`}
                role="region"
                aria-label="Use case list"
              >
                {filteredUseCases.length > 0 ? (
                  <div className="pb-2">
                    <label className="@3xl:hidden flex items-center gap-2 px-2.5 py-2 text-caption text-text-secondary">{/* REQ-595a: the header row is hidden below md, so a phone sorts here */}
                      Sort by
                      <select value={`${colSort?.key}:${colSort?.dir}`} onChange={(e) => { const [key, dir] = e.target.value.split(':'); setColSort({ key, dir }); }} className="flex-1 min-w-0 rounded border border-border bg-bg px-2 py-1 text-text-primary">
                        {[['value', 'Value a year'], ['score', 'Score'], ['name', 'Use case'], ['no', '#'], ['mvp', 'MVP'], ['docs', 'Docs']].flatMap(([k, l]) => [['desc', '▼'], ['asc', '▲']].map(([d, m]) => <option key={`${k}:${d}`} value={`${k}:${d}`}>{l} {m}</option>))}
                      </select>
                    </label>
                    {(shortlistOn || (showAllUcs && shortlisted.total > 20)) && (
                      <div data-value-shortlist="" className="flex items-center gap-3 flex-wrap px-2.5 py-2 text-caption text-text-secondary">
                        <span>{showAllUcs ? `All ${shortlisted.total} use cases` : `The ${filteredUseCases.length} most valuable of ${shortlisted.total} use cases${notCalculatedShown ? `; ${notCalculatedShown} not yet calculated` : ''}`}</span>
                        {shortlistOn && notCalculatedShown > 0 && bulkOn && mayEdit && !bulkHere?.running && (
                          <button data-variant="secondary" type="button" onClick={() => startCalc(allFilteredUseCases.filter((uc) => !isCalculated(calculated.byId[trackingIdOf(uc)])))} className="text-db-red-fg hover:underline font-medium">Calculate value</button>
                        )}
                        <button data-variant="secondary" type="button" onClick={() => setShowAllUcs(!showAllUcs)} className="text-db-red-fg hover:underline font-medium">{showAllUcs ? 'Show the top 20' : `Show all ${shortlisted.total}`}</button>
                      </div>
                    )}
                    <div data-use-case-head="" className={`${ROW_GRID} @max-3xl:hidden sticky top-0 z-10 bg-bg px-2.5 py-2 text-caption font-semibold uppercase tracking-[0.06em] text-text-tertiary`}>
                      <div>
                        {bulkOn && (
                          <input type="checkbox" aria-label="Select all" checked={bulkIds.length > 0 && bulkIds.length === filteredUseCases.filter((uc) => trackingIdOf(uc)).length}
                            onChange={(e) => setBulkPicked(e.target.checked ? new Set(filteredUseCases.map((uc) => trackingIdOf(uc)).filter(Boolean)) : new Set())} />
                        )}
                      </div>
                      {[['no', '#', ''], ['', '', ''], ['name', 'Use case', ''], ['mvp-docs', 'MVP / Docs', 'col-span-2 text-center'], ['score', 'Score', 'text-center'], ['value', 'Value a year', 'text-center']].map(([key, label, cls], i) => (
                        key === 'mvp-docs' ? (
                          <div key={key} className={`${cls} flex items-center justify-center gap-1.5`}>
                            {[['mvp', 'MVP'], ['docs', 'Docs']].map(([k, l], n) => (
                              <Fragment key={k}>
                                {n > 0 && <span aria-hidden="true">/</span>}
                                <button data-variant="secondary" type="button" data-sort-head={k} aria-sort={ariaSortOf(k)} onClick={() => toggleColSort(k)} className={`inline-flex min-h-6 items-center uppercase font-semibold tracking-[0.06em] ${colSort?.key === k ? 'text-text-primary' : ''}`}>{l}<span data-sort-marker="" aria-hidden="true">{colSort?.key === k ? (colSort.dir === 'asc' ? ' ▲' : ' ▼') : ' ↕'}</span></button>
                              </Fragment>
                            ))}
                          </div>
                        ) : key ? (
                          <button data-variant="secondary" type="button" key={key} data-sort-head={key} aria-sort={ariaSortOf(key)} onClick={() => toggleColSort(key)} className={`${cls} min-h-6 uppercase font-semibold tracking-[0.06em] ${key === 'no' || key === 'name' ? 'text-start' : ''} ${colSort?.key === key ? 'text-text-primary' : ''}`}>
                            {label}<span data-sort-marker="" aria-hidden="true">{colSort?.key === key ? (colSort.dir === 'asc' ? ' ▲' : ' ▼') : ' ↕'}</span>
                          </button>
                        ) : <div key={`gap${i}`} />
                      ))}
                    </div>
                    <div className={`space-y-1.5 ${filteredUseCases.length > 100 ? '[&_[data-use-case-row]]:[content-visibility:auto] [&_[data-use-case-row]]:[contain-intrinsic-size:auto_84px]' : ''}`}>{/* REQ-619 d: only a long list skips the paint of rows off screen, so a short list keeps all its text readable */}
                    {listRows(filteredUseCases)}
                    </div>
                  </div>
                ) : builtUseCases.length > 0 && archiveCounts[archiveView] === 0 ? (
                  <div data-archive-empty={archiveView} className="bg-surface border border-border/70 rounded-xl p-10 text-center shadow-elevated">
                    <Archive size={20} className="text-text-tertiary mx-auto mb-3" />
                    <p className="text-sm text-text-secondary">
                      {archiveView === 'archived' ? 'No archived use cases. Archive one from its card to move it here.' : 'Every use case of this run is archived.'}
                    </p>
                    <button data-variant="secondary" type="button" onClick={() => setArchiveView(archiveView === 'archived' ? 'active' : 'archived')} className="text-xs text-db-red-fg hover:underline mt-2 font-medium">
                      {archiveView === 'archived' ? 'Show active use cases' : 'Show archived use cases'}
                    </button>
                  </div>
                ) : builtUseCases.length > 0 ? (
                  <div className="bg-surface border border-border/70 rounded-xl p-10 text-center shadow-elevated">
                    <Search size={20} className="text-text-tertiary mx-auto mb-3" />
                    <p className="text-sm text-text-secondary">No use cases match your filters.</p>
                    <button data-variant="secondary"
                      onClick={clearAllFilters}
                      className="text-xs text-db-red-fg hover:underline mt-2 font-medium"
                    >
                      Clear all filters
                    </button>
                  </div>
                ) : null}
              </div>
              <QualityGateDrops results={results} />
            </div>
            )}
            {view === 'overview' && (
              <div {...resultsPanel('overview', view)} className="tab-panel-enter min-w-0 flex-1">
              <ResultsOverview
                panel={overviewPanel}
                onPanel={setOverviewPanel}
                outcomeBar={<RunOutcomeBar isProgressive={isProgressive} runOutcome={runOutcome} qualityBarCounts={qualityBarCounts} noneMeetsBar={noneMeetsBar} />}
                allUseCases={builtUseCases}
                valueOf={overviewValueOf}
                valueText={overviewMoneyText}
                onExcel={async (rows) => { // REQ-610: the Overview table's rows, in the order shown, as the one-click workbook
                  const { buildUseCasesXlsx } = await import('../lib/docgen/xlsxDoc.js');
                  const url = URL.createObjectURL(await buildUseCasesXlsx(rows, docValuesOf({ byId: calculated.byId, totals: valueTotals }), '', null, 'xlsx', { appUrl: appBaseUrl(), sessionId: selectedSessionId }));
                  Object.assign(document.createElement('a'), { href: url, download: planFiles({ ...defaultDocOptions('English', 2), businessName: runBusiness(selectedSession) || results?.business_name || '', kinds: ['xlsx'], languages: ['English'] })[0].name }).click();
                  URL.revokeObjectURL(url);
                }}
                pendingArtifacts={pendingArtifacts}
                docsMadeIds={docsMadeIds}
                artifactsRootFiles={artifactsRootFiles}
                artifactTree={artifactTree}
                artifactsLoading={artifactsLoading}
                generationPath={generationPath}
                selectedSessionId={selectedSessionId}
                loadArtifacts={loadArtifacts}
                loadFolder={loadFolder}
                showcase={showcase}
                assetFocus={assetFocus}
                viewFile={viewFile}
                openFileInTab={openFileInTab}
                downloadFile={downloadFile}
                onGenerateAll={mayEdit ? () => setDocsUcs(builtUseCases) : undefined}
                onInfographic={(uc) => { // REQ-574/620: the infographic of the whole run, or of one use case, as an SVG file
                  const f = infographicFile({ businessName: runBusiness(selectedSession) || results?.business_name || '', useCases: builtUseCases, values: docValuesOf({ byId: calculated.byId, totals: valueTotals }), summary: summaryParagraphs, foundations: foundationsList, language: docLanguageOf(selectedSession), useCase: uc || null });
                  saveBlob(new Blob([f.svg], { type: INFOGRAPHIC_MIME }), f.name);
                }}
                openUseCase={openUseCase}
                strategyDoc={strategyDoc}
              >
                <ResultsBusiness
                  allUseCases={builtUseCases}
                  avgInspireScore={avgInspireScore}
                  describeUseCase={describeUseCase}
                  domains={domains}
                  domainsSummary={domainsSummary}
                  feedbackState={feedbackState}
                  filterMvp={filterMvp}
                  hasMvpData={hasMvpData}
                  highPriorityCount={highPriorityCount}
                  mvpStateOf={mvpStateOf}
                  noneMeetsBar={noneMeetsBar}
                  runCounts={qualityBarCounts}
                  onShowUseCases={() => showView('usecases')}
                  results={results}
                  selectedFigures={selectedFigures}
                  setFilterMvp={setFilterMvp}
                  showRunValue={!embedded}
                  starredCount={starredCount}
                  summaryParagraphs={execParas}
                  techniqueCount={techniqueCount}
                  uniqueSubdomainCount={uniqueSubdomainCount}
                  v130Session={v130Session}
                  valueTotals={valueTotals}
                />
              </ResultsOverview>
              </div>
            )}
            {view === 'valuemap' && (
              <div {...resultsPanel('valuemap', view)} className="tab-panel-enter min-w-0 flex-1">
                {builtUseCases.length > 0
                  ? <ValueMap useCases={builtUseCases} valueTotals={valueTotals} openUseCase={openUseCase} onRunValueRow={onRunValueRow} />
                  : <p data-value-map-empty="" className="text-sm text-text-secondary">No use cases to map yet.</p>}
              </div>
            )}
          </div>
        </>
      )}

      {fileProblem && !docsPanelOpen && <FileProblem text={fileProblem} onDismiss={() => setFileProblem('')} className="fixed bottom-4 inset-x-4 z-toast mx-auto max-w-xl shadow-elevated" />}

        {calcFor && (
          <CalculateValueDialog key={trackingIdOf(calcFor)} uc={calcFor} table={tableOfUseCase(calcFor)} apiPostJson={apiPostJson} apiFetch={apiFetch} inspireDatabase={inspireDb} warehouseId={warehouseId}
            sessionId={selectedSessionId} saved={calculated.savedOf(trackingIdOf(calcFor))?.answers || null} version={calculated.savedOf(trackingIdOf(calcFor))?.version || null}
            values={valuesForDialog} mayEdit={mayEdit} onClose={closeCalc} />
        )}
      {docsUcs?.length > 0 && (
        <GenerateDocsDialog
          useCases={docsUcs}
          values={docValuesOf({ byId: calculated.byId, totals: valueTotals })}
          businessName={runBusiness(selectedSession) || results?.business_name || ""} language={docLanguageOf(selectedSession)} folder={generationPath} summary={summaryParagraphs} foundations={foundationsList}
          apiPostJson={apiPostJson} inspireDatabase={inspireDb} warehouseId={warehouseId} sessionId={selectedSessionId} levelNames={strategy.levelNames} runTotal={builtUseCases.length} regenerate={docsUcs.every((uc) => uc.docs_generated_at || docsMadeIds.has(trackingIdOf(uc)))}
          onReadOnly={showcase ? () => refuseInDemo() : undefined}
          onSaved={() => { setDocsMadeIds((prev) => new Set([...prev, ...docsUcs.map(trackingIdOf)])); loadArtifacts(generationPath, { shallow: true }); refreshUsecasesForSession(selectedSessionId); }}
          onClose={() => setDocsUcs(null)} />
      )}
      {implementUc && buildQueue.total > 1 && (
        <p data-build-queue="" role="status" className="fixed bottom-4 start-4 z-toast rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-primary shadow-elevated">
          Building MVP {buildQueue.total - buildQueue.left.length} of {buildQueue.total}
        </p>
      )}
      {readerIndex >= 0 && (
        <ReviewReader domain={String(filteredUseCases[readerIndex]._domain || '')} onClose={() => setExpandedUseCase(null)}>
          <UseCaseCard {...cardPropsFor(filteredUseCases[readerIndex], readerIndex)} expanded onToggle={() => setExpandedUseCase(null)} />
        </ReviewReader>
      )}
      {docsPanelOpen && <GenerateDocsPanel onGoToAssets={goToAsset} onView={viewFile} onDownload={downloadFile} problem={fileProblem} onDismissProblem={() => setFileProblem('')} />}
      {docView && <DocViewer name={docView.name} load={() => exportedFile(docView.path, docView.name, 'view')} onDownload={() => downloadFile(docView.path, docView.name)} onClose={() => setDocView(null)} />}
      {implementUc && selectedSessionId && inspireDb && warehouseId && (
        <ImplementWizard
          uc={implementUc}
          sessionId={selectedSessionId}
          settings={{ ...settings, warehouseId, inspireDatabase: inspireDb, notebookPath: settingsNotebookPath }}
          discoveryType={resultsDiscoveryType}
          apiFetch={apiFetch}
          apiPostJson={apiPostJson}
          focus={implementFocus}
          onClose={() => { setImplementUc(null); setImplementFocus(null); setBuildQueue({ left: [], total: 0 }); }}
          onImplemented={(data) => {
            setImplementUc(null);
            setImplementFocus(null);
            setImplementRefresh((n) => n + 1);
            if (stepBuildQueue()) return;
            onOpenImplement?.(String(selectedSessionId), data.use_case_id);
          }}
          onOpenBuild={onOpenImplement ? (useCaseId) => {
            setImplementUc(null);
            setImplementFocus(null);
            onOpenImplement(String(selectedSessionId), useCaseId);
          } : null}
        />
      )}
    </div>
  );
}

/* ── Stat Card ── */
function cardKeyOf(uc, idx = '') {
  const tid = trackingIdOf(uc);
  return tid ? `genie-uc-${tid}` : favoriteKeyOf(uc) || String(uc?.No ?? idx);
}

