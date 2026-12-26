import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { WAITING_FOR_ACCESS_CODE, filtersFailure, getApp, getDefaults, getFilters, getOverview, getPage, getSummary } from './api.js';
import { applyTheme, hueVars, rememberPalette, storedPalette } from './theme.js';
import { apiTables, apiValues, initialFilterState } from './filters.js';
import { AGENT_OPEN, EMPTY_LOOK, applyActions, changesView, visibleOf, topFact } from './agentView.js';
import { Icon } from './icons.jsx';
import { ACCESS_CHECKED, NoAccessScope, PlainNote, RetryProvider, ToastProvider, useToast } from './ui.jsx';
import Page, { readKey, readSorts } from './Page.jsx';
import WaitingForAccess from './WaitingForAccess.jsx';
import { isQueue, pageSections } from './Layouts.jsx';
import { hasPlan, pageMode, performanceOn, sectionTitle, shownSections } from './modes.js';
import ModeView from './ModeView.jsx';
import { asideNotice } from './setAside.js';
import SetAside from './SetAside.jsx';
const Admin = lazy(() => import('./Admin.jsx'));
import { ADMIN_ROUTE } from './admin.js';
import GeniePanel, { useGenie } from './Genie.jsx';
import Welcome from './Welcome.jsx';
import AvatarMenu from './AvatarMenu.jsx';
import { ValueChip } from './ValueCounter.jsx';
import { GenieScope, GenieState } from './AskGenie.jsx';
import Switcher from './Switcher.jsx';
import { LINK_STALE, UNKNOWN_PAGE, canonicalHash, parseHash, sectionHash, staleSection, unknownRoute, withRecord, workRecordHash } from './links.js';
import { MyViewProvider, useMyView } from './MyView.jsx';
import { windowParams } from './prefs.js';
import { DEFAULT_VIEW, visiblePages } from './hub.js';
import logo from './databricks-logo.png?inline';
import { shellDirection } from './direction.js';
import { markTourSeen, tourDue, tourKey } from './tourStart.js';
import Onboarding from './Onboarding.jsx';
import { MvpBadge, MvpDialog } from './MvpNotice.jsx';
import { helpAllowsTour, onboardDue } from './onboarding.js';
import { HelpContext } from './SectionHelp.jsx';
import { styleOfPage } from './kinds.js';
import './styles/mission.css';

const Tour = lazy(() => import('./Tour.jsx'));
const Performance = lazy(() => import('./Performance.jsx'));

const THEME_KEY = 'inspire-app-theme';
function useFavicon() {
  useLayoutEffect(() => {
    const link = document.querySelector('link[rel="icon"]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'icon' }));
    link.type = 'image/png';
    link.href = logo;
  }, []);
}

function Fatal({ error, onRetry }) {
  return (
    <div className="fatal" role="alert">
      <span className="mark-tile"><Icon name="info" size={18} /></span>
      <h1>{error.status === 401 ? 'Sign in to see this App' : 'This App could not start'}</h1>
      <PlainNote text={error.message} onRetry={onRetry} />
    </div>
  );
}

function startedFrom(state, filters) {
  if (!state.defaults || Object.values(state.sel || {}).some((values) => values?.length)) return false;
  return JSON.stringify(initialFilterState(filters).range) !== JSON.stringify(state.range);
}

function useHub(pages, asked) {
  const [hub, setHub] = useState(null);
  const [error, setError] = useState('');
  const [summaries, setSummaries] = useState({});
  const seq = useRef(0);
  const load = useCallback(() => {
    const mine = ++seq.current;
    getOverview(JSON.parse(asked)).then((data) => { if (mine === seq.current) { setHub(data); setError(''); } })
      .catch((e) => { if (mine === seq.current) setError(e); });
  }, [asked]);
  const summarize = useCallback((id) => getSummary(id).then((s) => setSummaries((x) => ({ ...x, [id]: s })))
    .catch((e) => setSummaries((x) => ({ ...x, [id]: { run: null, categories: {}, error: e.message } }))), []);
  useEffect(() => {
    pages.filter((p) => p.history).forEach((p) => summarize(p.id));
  }, [pages, summarize]);
  return { hub, error, summaries, load, summarize };
}

// REQ-506: no side rail. The sections a person can reach by link or from the avatar menu; Work is home and Genie is its own screen.
const railOf = (app, page) => shownSections([...pageSections(app, page), ...(performanceOn(app) ? ['performance'] : []), 'genie']);
// REQ-092: the App opens in Genie mode; a session with the closed flag (the test harness sets it) lands on Screen. Screen goes to the page's Work queue, or its dashboard when it has none.
const genieClosed = () => { try { return window.sessionStorage.getItem('inspire-genie-closed') === '1'; } catch { return false; } };
const holdGenie = (closed) => { try { if (closed) window.sessionStorage.setItem('inspire-genie-closed', '1'); else window.sessionStorage.removeItem('inspire-genie-closed'); } catch { } };
const screenSection = (app, page) => (railOf(app, page).includes('work') ? 'work' : 'dashboard');
const HOME_ROUTES = ['', 'home', 'overview'];
const OLD_SECTION = /^(#\/[^/?]+)\/(?:inbox|agent)(?=[?]|$)/;

function Shell({ app, onRefreshSiblings }) {
  const [mvp, setMvp] = useState(app.mvp_acknowledged ? '' : 'first');
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem(THEME_KEY) || app.theme; } catch { return app.theme; }
  });
  const [palette, setPalette] = useState(() => storedPalette(app.palette));
  const { prefs, update } = useMyView();
  const pages = app.pages;
  const known = useRef({ pages, last: prefs.last });
  known.current = { pages, last: prefs.last };
  const missed = useRef('');
  const resolve = useCallback(() => {
    const before = window.location.hash.replace(OLD_SECTION, '$1');
    if (unknownRoute(parseHash(before).route, known.current.pages)) missed.current = UNKNOWN_PAGE;
    const canon = (hash) => canonicalHash(hash, { pages: known.current.pages, last: known.current.last, sectionsOf: (p) => railOf(app, p), queueOf: (p) => pageMode(p).queue,
      landingOf: (p) => (genieClosed() ? (pageMode(p).queue && railOf(app, p).includes('work') ? 'work' : '') : 'genie') });
    let next = canon(before);
    if (HOME_ROUTES.includes(parseHash(before).route) && next) next = canon(`#/${encodeURIComponent(parseHash(next).route)}`) || next;
    if (!next && before !== window.location.hash) next = before;
    if (next) window.history.replaceState(window.history.state, '', next);
    if (next && staleSection(before, next)) missed.current = LINK_STALE;
    return parseHash(window.location.hash);
  }, []);
  const [link, setLink] = useState(resolve);
  const route = link.route;
  const [metas, setMetas] = useState({});
  const [states, setStates] = useState({});
  const [looks, setLooks] = useState({});
  const viewNow = useRef({});
  viewNow.current = { states, looks, metas };
  const agentView = useMemo(() => ({
    context: (id) => {
      const { states: st, looks: lk } = viewNow.current;
      return { view: { filters: apiValues(st[id]), columns: st[id]?.columns || {}, look: lk[id] || EMPTY_LOOK }, visible: visibleOf(id) };
    },
    apply: (id, actions) => {
      const { states: st, looks: lk, metas: mt } = viewNow.current;
      const before = { state: st[id] || initialFilterState(mt[id]?.filters), look: lk[id] || EMPTY_LOOK, hash: window.location.hash };
      const next = applyActions(before, actions, mt[id]?.filters);
      const restyled = changesView(actions);
      if (restyled) {
        setStates((s) => ({ ...s, [id]: next.state }));
        setLooks((l) => ({ ...l, [id]: next.look }));
      }
      if (next.route) window.location.hash = next.route;
      if (next.open) window.dispatchEvent(new CustomEvent(AGENT_OPEN, { detail: next.open }));
      return () => {
        if (restyled) {
          setStates((s) => ({ ...s, [id]: before.state }));
          setLooks((l) => ({ ...l, [id]: before.look }));
        }
        if (next.route) window.location.hash = before.hash || '#/';
      };
    },
  }), []);
  const [view, setView] = useState(DEFAULT_VIEW);
  const [touring, setTouring] = useState('');
  const [railCounts, setRailCounts] = useState({});
  const [tourFacts, setTourFacts] = useState({});
  const [helping, setHelping] = useState(null);
  const admin = route === ADMIN_ROUTE;
  const page = pages.find((p) => p.id === route) || (admin ? pages.find((p) => p.id === prefs.last) || pages[0] : null);
  const aside = asideNotice(page);
  const section = admin ? '' : (link.section === 'performance' && !performanceOn(app)) || (link.section === 'plan' && !(page && hasPlan(page))) ? 'dashboard' : link.section;
  const sectionsHere = page ? railOf(app, page) : [];
  const mode = pageMode(page);
  const fullChat = !admin && section === 'work' && !!page && mode.id === 'ask';
  const genieFull = !admin && section === 'genie' && !!page;
  const openGenie = () => { if (page && !fullChat && !genieFull) { holdGenie(false); window.location.hash = sectionHash(page.id, 'genie'); } };
  const genie = useGenie(app, page ? page.id : '', openGenie, agentView);
  const genieState = useMemo(() => ({ app, busy: genie.busy }), [app, genie.busy]);
  const { hub, error: hubError, summaries, load: loadHub, summarize } = useHub(pages, JSON.stringify(windowParams(prefs)));
  const hubWaiting = hubError && hubError.code === WAITING_FOR_ACCESS_CODE ? hubError : null;
  const shown = visiblePages(pages, hub);
  const toast = useToast();

  useFavicon();
  const shownIn = shellDirection(pages.find((p) => p.tour)?.tour, navigator.languages || [navigator.language]);
  useLayoutEffect(() => { document.documentElement.dir = shownIn.dir; document.documentElement.lang = shownIn.lang; }, [shownIn.dir, shownIn.lang]);
  useLayoutEffect(() => { applyTheme(palette, theme, app.style); }, [palette, app.style, theme]);
  useEffect(() => {
    const onHash = () => setLink(resolve());
    window.addEventListener('hashchange', onHash, true);
    return () => window.removeEventListener('hashchange', onHash, true);
  }, [resolve]);
  useEffect(() => {
    if (!missed.current) return;
    const said = missed.current;
    missed.current = '';
    toast(said);
  }, [link, toast]);
  useEffect(() => {
    if (page && !admin && prefs.last !== page.id) update((p) => ({ ...p, last: page.id }));
  }, [page?.id, admin]);
  const person = app.user?.email || app.user?.name || '';
  const onboarding = onboardDue(prefs);
  const tourAt = page && !admin && page.tour ? tourKey(person, page.id, page.tour.version) : '';
  useEffect(() => {
    if (!tourAt || touring || onboarding || !tourDue(tourAt, undefined, undefined, helpAllowsTour(prefs))) return;
    markTourSeen(tourAt);
    setTouring(page.id);
  }, [tourAt, onboarding]);
  const takeTour = useCallback(() => { if (tourAt) { if (genieFull) window.location.hash = sectionHash(page.id, screenSection(app, page)); markTourSeen(tourAt); setHelping(null); setTouring(page.id); } }, [tourAt, page?.id, genieFull]);
  const startHelp = useCallback((help) => { setTouring(''); setHelping(help); }, []);
  const keepFacts = useCallback((id, facts) => setTourFacts((x) => (JSON.stringify(x[id]) === JSON.stringify(facts) ? x : { ...x, [id]: facts })), []);
  useEffect(() => {
    document.title = admin ? `Admin · ${app.title}` : page ? `${page.title} · ${app.title}` : app.title;
  }, [page, admin, app.title]);
  const requested = useRef(new Set());
  const loadMeta = useCallback((id) => {
    if (requested.current.has(id)) return;
    requested.current.add(id);
    const settle = (meta) => {
      setMetas((x) => ({ ...x, [id]: meta }));
      setStates((s) => (s[id] && !startedFrom(s[id], meta.filters) ? s : { ...s, [id]: initialFilterState(meta.filters) }));
    };
    const start = (found) => {
      if (found?.range) setStates((s) => (s[id] ? s : { ...s, [id]: { range: found.range, sel: {}, defaults: true } }));
    };
    getDefaults(id).then(start).catch(() => {});
    getFilters(id).then(settle).catch((error) => settle(filtersFailure(error)));
  }, []);
  const retryMeta = useCallback((id) => { requested.current.delete(id); loadMeta(id); }, [loadMeta]);
  useEffect(() => { if (page && !aside) loadMeta(page.id); }, [page, aside, loadMeta]);
  // REQ-506: on the full-height Genie screen no Page is mounted to re-read, so after a grant or a check the shell re-reads the page's meta and data itself.
  // It keeps the latest read per page; the Page renders it on its first read when the person goes back, and clears it.
  const [warm, setWarm] = useState({});
  const rereadId = !admin && page && !aside && section === 'genie' ? page.id : '';
  useEffect(() => {
    if (!rereadId) return undefined;
    const again = () => {
      retryMeta(rereadId);
      const st = viewNow.current.states[rereadId];
      if (!st) return;
      const sorts = readSorts(viewNow.current.looks[rereadId]);
      const key = readKey(st, sorts);
      getPage(rereadId, apiValues(st), apiTables(st), sorts).then((data) => setWarm((w) => ({ ...w, [rereadId]: { key, data } }))).catch(() => {});
    };
    window.addEventListener(ACCESS_CHECKED, again);
    return () => window.removeEventListener(ACCESS_CHECKED, again);
  }, [rereadId, retryMeta]);
  const dropWarm = useCallback((id) => setWarm((w) => { if (!w[id]) return w; const next = { ...w }; delete next[id]; return next; }), []);

  const leave = () => { document.querySelector('.main')?.focus(); };
  const go = (id) => { window.location.hash = `#/${encodeURIComponent(id)}`; leave(); };
  const goSection = (s) => {
    const f = parseHash(window.location.hash).f;
    if (page) window.location.hash = sectionHash(page.id, s, new URLSearchParams(f && link.route === page.id ? { f } : {}));
  };
  const openRecord = (pageId, key) => {
    const target = pages.find((p) => p.id === pageId);
    if (target && isQueue(target)) window.location.hash = workRecordHash(pageId, key);
    else window.location.hash = withRecord(`#/${encodeURIComponent(pageId)}`, key);
    leave();
  };
  const perfScope = useMemo(() => ({ page: page?.id || '', filters: '' }), [page?.id]);
  const restyle = (nextPalette, nextTheme) => {
    applyTheme(nextPalette, nextTheme, app.style);
    setPalette(nextPalette);
    setTheme(nextTheme);
  };
  const choosePalette = (next) => { restyle(next, theme); rememberPalette(next, app.palette); };
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    restyle(palette, next);
    try { localStorage.setItem(THEME_KEY, next); } catch { /* private mode keeps the choice for this visit */ }
  };
  const ask = (q) => { openGenie(); genie.ask(q); };
  const explain = (request) => { if (!request.inPlace) openGenie(); return genie.explain(request); };
  const setPageState = (id) => (next) => setStates((s) => ({ ...s, [id]: next }));
  const setPageLook = (id) => (change) => setLooks((l) => ({ ...l, [id]: change(l[id] || EMPTY_LOOK) }));
  const themeKey = `${palette}:${theme}:${app.style}`;
  const chrome = { palette, built: app.palette, theme, onPalette: choosePalette, onTheme: toggleTheme, onMvp: () => setMvp('read') };
  const showGenie = () => { holdGenie(false); if (page) window.location.hash = sectionHash(page.id, 'genie'); };
  const showScreen = () => { holdGenie(true); if (page) window.location.hash = sectionHash(page.id, screenSection(app, page)); };
  const welcomed = !!page && !!prefs.welcomed[page.id];
  const welcome = (choice) => { update((p) => ({ ...p, welcomed: { ...p.welcomed, [page.id]: true } })); if (choice === 'genie') showGenie(); else showScreen(); };
  const genieProps = { app, genie, page, pages: shown, onPick: go, themeKey, fact: page ? topFact(page, tourFacts[page.id]) : '' };

  return (
    <GenieState.Provider value={genieState}>
    <HelpContext.Provider value={startHelp}>
    <div className="stage">
      <div className="app" data-ready="" data-layout={app.layout} data-density={prefs.density} data-app-style={styleOfPage(page)?.id}>
        <header className="top">
          <div className="mark" title={app.title}>
            <div className="mark-in">
              <span className="mark-tile logo"><img src={logo} alt="" width="22" height="22" /></span>
              <span className="mark-t"><b>{app.title}</b></span>
            </div>
            <MvpBadge onOpen={() => setMvp('read')} />
          </div>
          <Switcher pages={shown} page={page} hub={hub} summaries={summaries} onPick={go} onOpen={() => { loadHub(); onRefreshSiblings?.(); }} siblings={app.siblings || []} />
          <span className="sp" />
          {page && !admin && (
            <div className="mode-switch" role="group" aria-label="How to work" data-mode-switch>
              <button type="button" className="mode-b" data-mode="screen" aria-pressed={!genieFull} onClick={showScreen}>Screen</button>
              <button type="button" className="mode-b" data-mode="genie" data-tour="genie" aria-pressed={genieFull} onClick={showGenie}>Genie</button>
            </div>
          )}
          <span className="top-value" data-top-value>{page && !admin && <ValueChip page={page} />}</span>
          <AvatarMenu user={app.user} chrome={chrome} page={page} app={app} sections={sectionsHere} section={section} onSection={goSection} counts={railCounts.page === page?.id ? railCounts : {}} onTour={takeTour} canTour={!!page?.tour && !admin} />
        </header>
        <div className="body">
          <main className="main" tabIndex={-1}>
            <NoAccessScope key={page ? `page:${page.id}` : admin ? 'admin' : 'home'} app={app}>
            <RetryProvider value={loadHub}>
            {admin && <Suspense fallback={null}><Admin /></Suspense>}
            {!admin && !page && hubWaiting && <WaitingForAccess waiting={hubWaiting.detail} onCheck={loadHub} />}
            {!admin && page && aside && <SetAside text={aside} />}
            {!admin && page && !aside && section === 'work' && !welcomed && <Welcome page={page} onChoose={welcome} />}
            {!admin && page && !aside && section === 'performance' && (
              <GenieScope.Provider value={perfScope}>
                <ModeView key={page.id} mode={mode.id} part="Performance" app={app} page={page} genie={genie}
                  fallback={<Performance key={page.id} app={app} page={page} summary={summaries[page.id]} onRecord={openRecord} onExplain={explain} genieBusy={genie.busy} />} />
              </GenieScope.Provider>
            )}
            {!admin && page && !aside && section === 'plan' && <ModeView key={page.id} mode={mode.id} part="Plan" app={app} page={page} />}
            {!admin && page && !aside && section !== 'performance' && section !== 'plan' && section !== 'genie' && (
              <Page key={page.id} app={app} page={page} meta={metas[page.id]} state={states[page.id]} onState={setPageState(page.id)} look={looks[page.id] || EMPTY_LOOK}
                onLook={setPageLook(page.id)} themeKey={themeKey} onAsk={ask} onExplain={explain} genieBusy={genie.busy} hubEntry={hub?.pages?.[page.id]}
                summary={summaries[page.id]} view={view} onView={setView} genie={genie} section={section} tab={link.tab} focus={link.focus} chrome={chrome}
                onCounts={setRailCounts} onRecord={openRecord} onRetryMeta={() => retryMeta(page.id)} onRetrySummary={() => summarize(page.id)}
                onTour={page.tour ? takeTour : null} onTourFacts={keepFacts} warm={warm[page.id]} onWarm={() => dropWarm(page.id)} />
            )}
            </RetryProvider>
            </NoAccessScope>
            {genieFull && !aside && <div className="genie-full" data-genie-full=""><GeniePanel {...genieProps} onClose={showScreen} /></div>}
          </main>
        </div>
        <Onboarding />
        {mvp && <MvpDialog firstOpen={mvp === 'first'} onDone={() => setMvp('')} />}
        {page && (helping || touring === page.id) && page.tour && (
          <Suspense fallback={null}>
            <Tour key={`${page.id}:${page.tour.version}:${helping ? 'help' : 'tour'}`} tour={page.tour} help={helping} facts={tourFacts[page.id]} queue={isQueue(page)}
              section={section} onSection={goSection} onEnd={() => { setTouring(''); setHelping(null); }} />
          </Suspense>
        )}
      </div>
    </div>
    </HelpContext.Provider>
    </GenieState.Provider>
  );
}

export default function App() {
  const [app, setApp] = useState(null);
  const [error, setError] = useState(null);
  const boot = useCallback(() => getApp().then((got) => { setError(null); setApp(got); }).catch(setError), []);
  const refreshSiblings = useCallback(() => getApp().then((got) => setApp((a) => (a ? { ...a, siblings: got.siblings || [] } : a))).catch(() => {}), []);
  useEffect(() => { boot(); }, [boot]);
  useLayoutEffect(() => { if (!app) applyTheme('default', window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', 'a'); }, [app]);
  return (
    <ToastProvider>
      {error ? (error.code === WAITING_FOR_ACCESS_CODE ? <WaitingForAccess waiting={error.detail} onCheck={boot} /> : <Fatal error={error} onRetry={boot} />) : app ? <MyViewProvider person={app.user?.email || app.user?.name}><Shell app={app} onRefreshSiblings={refreshSiblings} /></MyViewProvider>
        : <div className="boot" role="status"><span className="ring" /><span>Opening the App…</span></div>}
    </ToastProvider>
  );
}
