import { createPortal } from 'react-dom';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, Rows3, Coins, TrendingUp, Globe, SlidersHorizontal, Clock, ClipboardCheck } from 'lucide-react';
import { PlainMessage } from './TechnicalDetails';
import { labelOf as currencyLabel } from './CurrencySelect.jsx';
import { runCurrencyOf } from '../lib/runCurrency';
import DrawerShell from './DrawerShell';
import { canAcceptAndSave } from '../lib/valueFooter';
import BusyNote from './BusyNote';
import ValueHistory from './ValueHistory';
import { moneyText } from './ValueBox';
import MeasureSettings from './valueWizard/MeasureSettings.jsx';
import StepFactors from './valueWizard/StepFactors.jsx';
import ValueCharts from './valueWizard/ValueCharts.jsx';
import FormulaBar from './valueWizard/FormulaBar.jsx';
import StepSave from './valueWizard/StepSave.jsx';
import StepQuestion from './valueWizard/StepQuestion.jsx';
import { StepKind, StepKinds } from './valueWizard/Steps.jsx';
import StepScope from './value/StepScope.jsx';
import TuneFromDataOption from './value/TuneFromDataOption.jsx';
import StepFilter from './value/StepFilter.jsx';
import StepMacro from './value/StepMacro.jsx';
import StepEconomics from './value/StepEconomics.jsx';
import StepAdjustments from './value/StepAdjustments.jsx';
import StepStory from './value/StepStory.jsx';
import usePreview from './valueWizard/usePreview.js';
import { nameOfUseCase, trackingIdOf } from '../lib/useCaseFields';
import { measureOfSaved } from '../lib/measureSettings.js';
import { VALUE_LABELS, dialogTitleFor } from '../lib/valueLabels';
import { outsideValueRange, rangeNote } from '../lib/valueBulk.js';
import { FILTER_ROUTE, SCOPE_ROUTE, filterBodyOfChoice, scopeChoices, scopeOfChoice } from '../lib/valueScope.js';
import { paramsOf, storyAnswers, storyOf } from '../lib/valueStory.js';
import { CASE_PLAN_ROUTE, FALLBACK_NOTICE, PERIOD_ASSUMED_NOTICE, isDeterministicFailure, noModelNotice, bodyOf, carryAnswers, driversOn, factorsOf, initialAnswers, keptPlanOf, likelyLineOf, reviewLineOf, showsFactors } from '../lib/valueWizard.js';
import { singleFlight } from '../lib/singleFlight.js';

const messageOf = (err) => String(err?.message || err || 'The value could not be saved.');
// REQ-1540 (option A, D-C123-1): seven plain steps. Kinds and each kind are one step; the story and the terms are one step.
const STEPS = ['Your data', 'What it is worth', 'Market factors', 'Outside data', 'Your own items', 'Timing and costs', 'Check and save'];
const STEP_ICONS = [Rows3, Coins, TrendingUp, Globe, SlidersHorizontal, Clock, ClipboardCheck];
const StepIcon = ({ index }) => { const Icon = STEP_ICONS[index]; return <Icon size={14} aria-hidden="true" className="shrink-0" />; };
const btn = 'rounded-md border border-border px-3 py-1.5 text-sm text-text-secondary hover:bg-bg-subtle disabled:opacity-50';
const primary = 'rounded-md bg-primary-solid hover:bg-primary-solid-hover px-3 py-1.5 text-sm font-semibold text-primary-fg disabled:opacity-50';
// RC6-B-04: the story's data line counts the rows read, so it says records; the use case's own noun (unusual transaction) counts something else.
const STORY_NOUN = 'record';
const withoutChoice = ({ choice, ...rest }) => rest; // eslint-disable-line no-unused-vars
// A reopened value keeps the scope it was saved with; which card it was is read back from its structure.
const scopeFromSaved = (s) => (s ? { ...s, choice: s.filters?.length ? 'filter' : s.window ? 'last_12' : 'all' } : null);
const STEP_OF = { data: STEPS[0], kinds: STEPS[1], market: STEPS[2], outside: STEPS[3], adjustments: STEPS[4], economics: STEPS[5], story: STEPS[6], terms: STEPS[6] };
const mainStepOf = (page) => (page.startsWith('driver:') ? STEPS[1] : STEP_OF[page]);
// The Formula bar names a kind page `kind:<id>`; the dialog names it `driver:<id>`.
// REQ-782-02: the bar shows on every step, so before the plan arrives (the Data step) it shows its boxes empty.
const NO_PLAN = { drivers: [], economic_factors: [] };
const NO_ANSWERS_BASE = { drivers: {} };
const barStepOf = (p) => (p.startsWith('driver:') ? `kind:${p.slice(7)}` : p);
const pageOfBarStep = (p) => (p.startsWith('kind:') ? `driver:${p.slice(5)}` : p);

// REQ-544/REQ-782: the Calculate value wizard in 8 steps (Data, Kinds, Each kind, Market and public data, Your adjustments, Over time and cost, Value story, Terms and accept). It opens on the records found
// (POST value/scope) and shows no money; the case plan is asked once, when the Data step is left, with the chosen scope; every amount on
// screen is the server's reply to POST preview; "Accept and save" is the one PUT. `values` saves, reads history and undoes.
export default function CalculateValueDialog({ uc, table, apiPostJson, apiFetch, inspireDatabase, warehouseId, sessionId, saved = null, version = null, values, measure = null, mayEdit = true, onClose }) {
  const useCaseId = trackingIdOf(uc);
  const base = { inspire_database: inspireDatabase, warehouse_id: warehouseId, session_id: String(sessionId), use_case_id: useCaseId, table };
  const [factsState, setFactsState] = useState({ status: 'loading', facts: null, error: '' });
  const [factsTry, setFactsTry] = useState(0);
  const [scope, setScope] = useState(() => scopeFromSaved(saved?.shape === 2 ? saved.scope : null));
  const [planState, setPlanState] = useState({ status: 'idle', plan: null, error: '' });
  const [ask, setAsk] = useState(null);
  const [answers, setAnswers] = useState(null);
  const currency = runCurrencyOf(sessionId, saved); // REQ-789: set once on the start wizard, shown here as a label
  const [page, setPage] = useState('data');
  const [trail, setTrail] = useState([]);
  const pageRef = useRef('data');
  const [savedKey, setSavedKey] = useState('');
  const [done, setDone] = useState(false);
  const [macroPage, setMacroPage] = useState('macro:offer');
  const [focusTick, setFocusTick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  useEffect(() => { if (page !== 'terms') setAccepted(false); }, [page]); // REQ-507 E4: the approval lives on the Terms page only, so a changed number clears it
  const [include, setInclude] = useState(null);
  const [calcWaiting, setCalcWaiting] = useState(false);
  const [error, setError] = useState('');
  const [rail, setRail] = useState(null); // REQ-1542 option A: the side column that holds the step list
  const [history, setHistory] = useState([]);
  const askedFacts = useRef({ key: '', promise: null });
  const asked = useRef({ key: '', promise: null });
  const planKey = useRef('');
  const post = (route, body) => apiPostJson(route, { ...base, ...body });
  const get = useCallback((route, query) => apiFetch(`${route}?${new URLSearchParams(query || {}).toString()}`), [apiFetch]);

  // The records found come first; one request per try, even when the effect runs twice (React strict mode).
  useEffect(() => {
    let live = true;
    setFactsState((s) => ({ ...s, status: 'loading', error: '' }));
    const key = String(factsTry);
    if (askedFacts.current.key !== key) askedFacts.current = { key, promise: apiPostJson(SCOPE_ROUTE, base) };
    askedFacts.current.promise
      .then((got) => {
        if (!live) return;
        if (!got?.facts) throw new Error('go/inspire could not read the data for this use case.');
        setFactsState({ status: 'ready', facts: got.facts, error: '' });
      })
      .catch((err) => { if (live) setFactsState({ status: 'error', facts: null, error: messageOf(err), final: isDeterministicFailure(err) }); });
    return () => { live = false; };
  }, [factsTry]); // eslint-disable-line react-hooks/exhaustive-deps

  // The case plan is asked when the Data step is left, once per scope.
  useEffect(() => {
    if (!ask) return undefined;
    let live = true;
    setPlanState({ status: 'loading', plan: null, error: '' });
    // REQ-544/REQ-435: a calculated value reopens with the plan it was saved with (the model would write a new one and move the total); the first ask only, so a changed scope still asks.
    const kept = ask.id === 1 ? keptPlanOf(saved) : null;
    if (asked.current.key !== ask.id) asked.current = { key: ask.id, promise: kept ? Promise.resolve({ plan: kept }) : apiPostJson(CASE_PLAN_ROUTE, { ...base, scope: ask.scope, currency: ask.currency }) };
    asked.current.promise
      .then((first) => {
        let got = first;
        if (!live) return;
        // C72-VALUE-NODATA: a table with no rows still goes on, with a plan of editable assumptions: the person's own input wins.
        if (got?.skipped && got.manual_plan) got = { plan: got.manual_plan };
        if (got?.skipped) throw Object.assign(new Error(got.reason || 'go/inspire found no records to plan a value on.'), { status: 422 });
        if (!got?.plan) throw new Error('go/inspire got no plan back for this use case.');
        setPlanState({ status: 'ready', plan: got.plan, error: '' });
        setAnswers((prev) => {
          const next = prev ? carryAnswers(got.plan, prev) : initialAnswers(got.plan, saved);
          return { ...next, scope: ask.scope, currency: ask.currency };
        });
      })
      .catch((err) => { if (live) setPlanState({ status: 'error', plan: null, error: messageOf(err), final: isDeterministicFailure(err) }); });
    return () => { live = false; };
  }, [ask]); // eslint-disable-line react-hooks/exhaustive-deps

  const plan = planState.plan;
  const facts = factsState.facts;
  // Before the plan is in, the formula bar reads the chosen scope (C86-VALUE-RECORDS0).
  const NO_ANSWERS = { ...NO_ANSWERS_BASE, scope };
  const preview = usePreview(plan && answers ? plan : null, answers, apiPostJson);
  const loadHistory = useCallback(() => values.history(useCaseId).then(setHistory, () => setHistory([])), [values, useCaseId]);
  useEffect(() => { if (version) loadHistory(); }, [version]); // eslint-disable-line react-hooks/exhaustive-deps

  const ready = Boolean(plan && answers);
  const hasMacro = ready && (plan.economic_factors || []).length > 0;
  const factorsOn = ready && showsFactors(plan, answers);
  const pages = useMemo(() => ['data', 'kinds', ...(ready ? [...driversOn(plan, answers).map((d) => `driver:${d.id}`), ...(factorsOn ? ['market'] : []), ...(hasMacro ? ['outside'] : []), 'adjustments', 'economics', 'story', 'terms'] : [])], [plan, answers, ready, hasMacro, factorsOn]);
  // Edit on a formula box: the first input of the page that made it takes the focus (a slider first, as the page's own control).
  useEffect(() => {
    if (!focusTick) return;
    const body = document.querySelector('[data-wizard-body]');
    (body?.querySelector('input[type="range"]') || body?.querySelector('input'))?.focus();
  }, [focusTick]);
  // The recommended scope card starts picked, so Next works from the Data step; the person can pick another.
  useEffect(() => {
    if (!facts || scope) return;
    const pick = scopeChoices(facts).find((c) => c.recommended) || { id: 'all', label: 'All data' };
    setScope({ ...(scopeOfChoice(pick.id, facts) || { phrase: pick.label, filters: [], window: null }), choice: pick.id });
  }, [facts, scope]);

  const trailRef = useRef([]);
  const go = (p) => { setError(''); setDone(false); trailRef.current = [...trailRef.current, pageRef.current]; setTrail(trailRef.current); pageRef.current = p; setPage(p); };
  const back = () => {
    setError('');
    const p = trailRef.current[trailRef.current.length - 1];
    if (!p) return;
    setDone(false);
    trailRef.current = trailRef.current.slice(0, -1); setTrail(trailRef.current); pageRef.current = p; setPage(p);
  };
  const calculated = Boolean(answers) && savedKey === JSON.stringify([answers.scope, answers.drivers, answers.economics, answers.attribution_pct]);

  const edit = (fn) => { setError(''); setAnswers((a) => fn(a)); };
  const setInput = (id, askId, v) => edit((a) => ({ ...a, drivers: { ...a.drivers, [id]: { ...a.drivers[id], inputs: { ...a.drivers[id].inputs, [askId]: v } } } }));
  const toggleDriver = (id) => edit((a) => ({ ...a, drivers: { ...a.drivers, [id]: { ...a.drivers[id], on: !a.drivers[id].on } } }));
  const setFactor = (id, patch) => edit((a) => ({ ...a, economic_factors: { ...a.economic_factors, [id]: { ...a.economic_factors?.[id], ...patch } } }));
  const setCredit = (v) => edit((a) => ({ ...a, attribution_pct: v }));
  const setEconomics = (e) => edit((a) => ({ ...a, economics: e }));
  const setAdjustments = (rows) => edit((a) => ({ ...a, adjustments: rows }));
  const setConfidence = (c) => edit((a) => ({ ...a, confidence: c }));
  // A market series saved into the plan moves its factor to the public value and ticks it: the person chose it.
  const setPlan = (next) => {
    const moved = factorsOf(next).filter((f) => { const old = factorsOf(plan).find((o) => o.id === f.id); return old && old.likely_pct !== f.likely_pct; });
    setPlanState((s) => ({ ...s, plan: next }));
    if (moved.length) edit((a) => ({ ...a, economic_factors: { ...a.economic_factors, ...Object.fromEntries(moved.map((f) => [f.id, { on: true, pct: Number(f.likely_pct) }])) } }));
  };
  // One parameter of the story table edited: an estimate, a cost, the ramp or a factor.
  const setParam = (id, v) => {
    if (id === 'ramp_pct') return setEconomics({ ...answers.economics, ramp_pct: v });
    if (id === 'build_cost' || id === 'run_cost_per_year') { const e = { ...answers.economics, [id]: v }; if (!v) delete e[id]; return setEconomics(e); }
    const f = factorsOf(plan).find((x) => x.id === id);
    if (f) { setPlanState((s) => ({ ...s, plan: { ...s.plan, economic_factors: factorsOf(s.plan).map((x) => (x.id === id ? { ...x, likely_pct: v } : x)) } })); return setFactor(id, { pct: v }); }
    const d = driversOn(plan, answers).find((x) => x.asks.some((a) => a.id === id && a.source === 'estimate'));
    return d ? setInput(d.id, id, v) : undefined;
  };
  const setOwner = (id, text) => edit((a) => ({ ...a, story: { ...a.story, owners: { ...a.story?.owners, [id]: text } } }));

  // The one save: Accept and save. REQ-472 (c): a plan the model review did not approve is saved as an estimate, as its review line says.
  // REQ-442/497: Calculate now is the same save with calculated false (a Provisional estimate), from any page before the Terms step.
  const saveFlight = useRef(null);
  if (!saveFlight.current) saveFlight.current = singleFlight((run) => run());
  const save = (final, accepted = true) => saveFlight.current(() => saveOnce(final, accepted));
  const saveOnce = async (final, accepted) => {
    setBusy(true); setError('');
    try {
      // RC7W-W4-20: a review that failed (no model) says nothing of a value saved calculated: it keeps its own review (an older save has none).
      const review = !plan.review?.model && saved?.calculated ? saved.plan?.review : plan.review;
      const confirmed = accepted && review?.approved !== false;
      const sent = bodyOf(plan, final, confirmed).answers;
      // REQ-457: the measure settings ride along: the wizard's live ones, else the saved ones (initialAnswers drops unknown fields).
      await values.run(useCaseId, table, { ...sent, origin: 'person', ...(measure ? measure.values : measureOfSaved(saved)), plan: { ...bodyOf(plan, final).plan, ...(review && yearly?.total ? { review: { ...review, accepted_amount: yearly.total.amount } } : {}) } });
      setSavedKey(confirmed ? JSON.stringify([final.scope, final.drivers, final.economics, final.attribution_pct]) : '');
      if (pageRef.current !== 'terms') go('terms');
      setDone(true);
      loadHistory();
      if (accepted) onClose();
    } catch (err) {
      setError(messageOf(err));
    } finally { setBusy(false); }
  };
  const approve = (storyAns) => {
    const final = { ...answers, story: { ...answers.story, ...storyAns } };
    setAnswers(final);
    return save(final);
  };
  // REQ-442, RC6-B-05: Calculate now works on every step. Before the case plan is in, it asks for the plan with the scope so far (the recommended
  // one when none is picked), waits for it with the footer showing progress, then saves the plan defaults as a Provisional estimate.
  const askPlan = (sc) => {
    const body = withoutChoice(sc);
    const key = JSON.stringify([body.phrase, body.filters, body.window, currency]); // row counts do not re-ask: the prefetch before the count stands
    if (planKey.current !== key) { planKey.current = key; setAsk((a) => ({ id: (a?.id || 0) + 1, scope: body, currency })); }
  };
  // RC7W-W4-03: the plan is asked as soon as the Data step shows a settled scope, so its anchor shows there and Next does not wait from zero.
  // Last 12 months is counted first (its window is part of the ask), so the plan is asked once, with the window.
  const countLast12 = async () => {
    const out = await post(FILTER_ROUTE, filterBodyOfChoice('last_12', facts));
    if (!out?.scope) throw new Error('go/inspire could not count the last 12 months.');
    return { ...out.scope, choice: 'last_12' };
  };
  const unCounted = (sc) => sc?.choice === 'last_12' && sc.rows_after == null;
  useEffect(() => {
    if (page !== 'data' || !facts || !scope || scope.choice === 'filter') return undefined;
    // The card that starts picked waits a moment for the person's own pick, so a quick pick asks once, not twice.
    const timer = setTimeout(() => { if (unCounted(scope)) countLast12().then((c) => setScope((s) => (unCounted(s) ? c : s)), () => {}); else askPlan(scope); }, 1000);
    return () => clearTimeout(timer);
  }, [page, facts, scope]); // eslint-disable-line react-hooks/exhaustive-deps
  const calculateNow = () => {
    if (ready) return save(answers, false);
    let sc = scope;
    if (!sc) {
      const pick = scopeChoices(facts).find((c) => c.recommended) || { id: 'all', label: 'All data' };
      sc = { ...(scopeOfChoice(pick.id, facts) || { phrase: pick.label, filters: [], window: null }), choice: pick.id };
      setScope(sc);
    }
    askPlan(sc);
    setError('');
    setCalcWaiting(true);
    return undefined;
  };
  const undo = async () => {
    setBusy(true); setError('');
    try {
      const got = await values.undo(useCaseId);
      if (got.answers?.shape === 2 && plan) { setAnswers(initialAnswers(plan, got.answers)); setSavedKey(''); }
      loadHistory();
    } catch (err) {
      setError(messageOf(err));
    } finally { setBusy(false); }
  };

  const onNext = async () => {
    setError('');
    if (page === 'data') {
      let chosen = scope;
      if (unCounted(scope)) {
        setBusy(true);
        try {
          chosen = await countLast12();
          setScope(chosen);
        } catch (err) { setError(messageOf(err)); setBusy(false); return; }
        setBusy(false);
      }
      askPlan(chosen);
      return go('kinds');
    }
    return go(pages[pages.indexOf(page) + 1]);
  };

  const noun = plan?.case_noun || saved?.plan?.case_noun || facts?.noun || 'record';
  const driver = plan?.drivers.find((d) => page === `driver:${d.id}`);
  const last = page === 'terms';
  const anyOn = ready ? driversOn(plan, answers).length > 0 : false;
  const scopeDone = scope?.choice && (scope.choice !== 'filter' || Number.isFinite(Number(scope.rows_after)));
  const nextOff = busy || (page === 'data' && (!facts || !scopeDone)) || (page !== 'data' && !ready) || (page === 'kinds' && !anyOn);
  const calcOff = busy || calcWaiting || (!ready && (!facts || (page === 'data' && !scopeDone))) || (ready && !anyOn);
  const calcWhy = !ready ? (!facts ? 'go/inspire is reading your data' : page === 'data' && !scopeDone ? 'Check your filter first' : 'Work out the value with the numbers so far')
    : !anyOn ? 'Tick a kind of value first' : 'Save these numbers as a provisional estimate';
  const money = page !== 'data';
  // D21/D24: "Up to date" only when a value exists; a missing one says Calculating; no kind ticked says what to tick. No money before the Data step is done.
  const footerBusy = money && (!ready ? planState.status !== 'error' : anyOn && preview.status !== 'error' && !(preview.status === 'ready' && preview.yearly));
  const footerNote = !money || footerBusy ? '' : !ready ? 'No value yet'
    : !anyOn ? 'Tick a kind of value to calculate.' : preview.status === 'error' ? 'Could not update' : 'Up to date';
  const yearly = preview.yearly;
  // REQ-448/544: a total outside 100K-100M is warned on the kind step and on Terms before it is saved; it never blocks.
  const rangeWarn = yearly && outsideValueRange(yearly.total?.amount) && (
    <p role="note" data-value-range-note="" className="rounded-md border border-warning/40 bg-warning-bg px-3 py-1.5 text-sm text-warning-fg">{rangeNote(yearly.total.unit, yearly.total.amount)}</p>
  );
  const errorBox = error && <PlainMessage text={error} role="alert" dir="auto" className="rounded-md border border-error/30 bg-error-bg px-3 py-2 text-sm text-error-fg" />;
  // The macro step has its own sub-pages; a page outside them (Skip) returns to its first.
  const onMacroPage = (p) => setMacroPage(p.startsWith('macro:') ? p : 'macro:offer');
  const fold = 'rounded-lg border border-border px-3 py-1';
  const foldTitle = 'cursor-pointer text-sm font-semibold text-text-primary';
  // The plan Calculate now waited for is in: save it. A plan that failed, or has no kind ticked, lands on Kinds, which shows why.
  useEffect(() => {
    if (!calcWaiting) return;
    if (planState.status === 'error') { setCalcWaiting(false); if (pageRef.current !== 'kinds') go('kinds'); return; }
    if (!ready) return;
    setCalcWaiting(false);
    if (anyOn) save(answers, false); else if (pageRef.current !== 'kinds') go('kinds');
  }, [calcWaiting, planState.status, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const ticked = ready ? driversOn(plan, answers) : [];
  const story = ready ? storyOf({ useCase: nameOfUseCase(uc), noun: STORY_NOUN, currency: answers.currency, scope: answers.scope, drivers: ticked, projection: yearly?.projection, economics: answers.economics, tuned: yearly?.tuned_from_data === true, adjustments: yearly?.adjustments }) : null;
  const params = ready ? paramsOf(plan, answers, yearly) : null;
  const includeDocs = include ?? answers?.story?.include_in_docs !== false;
  const acceptAndSave = () => { if (!canAcceptAndSave({ accepted, busy })) return; const final = { ...answers, story: { ...answers.story, ...storyAnswers({ text: story.text, params, include_in_docs: includeDocs }) } }; setAnswers(final); return save(final); };
  const body = () => {
    if (page === 'data') {
      if (factsState.status === 'error') {
        return (
          <div className="space-y-3 py-6 text-center">
            <PlainMessage text={factsState.error} role="alert" dir="auto" className="rounded-md border border-error/30 bg-error-bg px-3 py-2 text-sm text-error-fg" />
            {!factsState.final && <button data-variant="secondary" type="button" className={btn} onClick={() => setFactsTry((n) => n + 1)}>{VALUE_LABELS.retry}</button>}
          </div>
        );
      }
      if (!facts) return <BusyNote data-wizard-loading="" className="flex flex-col items-center py-8 text-center text-sm text-text-secondary" text="Reading your data to plan the value." />;
      const counted = Number.isFinite(Number(scope?.rows_after)) && scope?.choice !== 'all';
      return (
        <div data-wizard-page="data" className="flex flex-1 flex-col space-y-5">
          <StepQuestion question="Which records should we count?" explainer="Pick the rows that still look like today." example="all records, or the last 12 months." />
          {['scope:facts', 'scope:choice'].map((p) => (
            <StepScope key={p} page={p} facts={facts} scope={scope} useCase={{ noun }} post={post}
              onScope={(s) => { setError(''); setScope(s); }} onFacts={(f) => { setFactsState({ status: 'ready', facts: f, error: '' }); setScope(null); }} />
          ))}
          {plan?.likely_value && <p data-likely-value="" className="text-sm font-semibold text-text-primary">{likelyLineOf(plan.likely_value, answers?.attribution_pct)}</p>}
          <TuneFromDataOption onChange={(on) => edit((a) => ({ ...a, tune_from_data: on }))} />
          <p data-run-currency="" className="text-sm font-semibold text-text-primary">Currency of the amounts: {currencyLabel(currency)}</p>
          {scope?.choice === 'filter' && <StepFilter facts={facts} scope={scope} post={post} onScope={(s) => setScope(s)} />}
          {counted && <p data-scope-count="" className="rounded-md border border-border bg-bg-subtle px-3 py-2 text-sm font-semibold text-text-primary">{`After the filter: ${Number(scope.rows_after).toLocaleString('en-US')} of ${Number(scope.rows_before ?? facts.rows).toLocaleString('en-US')} ${noun}s`}</p>}
          {errorBox}
        </div>
      );
    }
    if (planState.status === 'error') {
      return (
        <div className="space-y-3 py-6 text-center">
          <PlainMessage text={planState.error} role="alert" dir="auto" className="rounded-md border border-error/30 bg-error-bg px-3 py-2 text-sm text-error-fg" />
          {!planState.final && <button data-variant="secondary" type="button" className={btn} onClick={() => setAsk((a) => ({ ...a, id: a.id + 1 }))}>{VALUE_LABELS.retry}</button>}
        </div>
      );
    }
    if (!ready) return <BusyNote data-wizard-loading="" className="flex flex-col items-center py-8 text-center text-sm text-text-secondary" text="Reading your data to plan the value." />;
    const kindAt = driver ? ticked.findIndex((d) => d.id === driver.id) + 1 : 0;
    return (
      <>
        {!plan.model && <p role="note" data-fallback-notice="" className="rounded-md border border-warning/40 bg-warning-bg px-3 py-1.5 text-sm text-warning-fg">{plan.model_reason ? noModelNotice(plan.model_reason) : FALLBACK_NOTICE}</p>}
        {plan.period_assumed && <p role="note" data-period-assumed="" className="rounded-md border border-warning/40 bg-warning-bg px-3 py-1.5 text-sm text-warning-fg">{PERIOD_ASSUMED_NOTICE}</p>}
        {(page === 'kinds' || last) && reviewLineOf(plan.review) && <p role="note" data-value-review="" title={last ? reviewLineOf(plan.review) : undefined} className={`rounded-md border border-border bg-bg-subtle px-3 py-1 text-sm text-text-secondary${last ? ' truncate' : ''}`}>{reviewLineOf(plan.review)}</p>}
        {page === 'kinds' && <StepKinds plan={plan} answers={answers} onToggle={toggleDriver} />}
        {driver && (
          <>
            {rangeWarn}
            <StepKind useCase={nameOfUseCase(uc)} plan={plan} driver={driver} kindAt={kindAt} kindOf={ticked.length} answers={answers} yearly={yearly} onInput={setInput} status={preview.status} error={preview.error} />
          </>
        )}
        {page === 'market' && (
          <>
            <StepQuestion question="Does the market change this value?" explainer="Tick the trends you believe in." example="a price index" />
            <StepFactors plan={plan} answers={answers} yearly={yearly} onFactor={setFactor} status={preview.status} error={preview.error} />
          </>
        )}
        {page === 'outside' && (
          <>
            <StepQuestion question="Should we compare with outside data?" explainer="Skip this if you have none." example="a public growth rate" />
            <StepMacro plan={plan} onPlan={setPlan} get={get} post={post} inspireDatabase={inspireDatabase} warehouseId={warehouseId} page={macroPage} onPage={onMacroPage} />
          </>
        )}
        {page === 'adjustments' && <StepQuestion question="Is there anything else we should know?" explainer="Add what our data cannot show." example="a signed contract: 50,000 a year" />}
        {page === 'adjustments' && <StepAdjustments plan={plan} answers={answers} yearly={yearly} onAdjustments={setAdjustments} status={preview.status} error={preview.error} />}
        {page === 'economics' && (
          <>
            <StepQuestion question="How fast will it pay off?" explainer="Share you win each year, and your costs." example="30%, then 60%, then 100%" />
            <StepEconomics page="ramp" answers={answers} currency={answers.currency} projection={yearly?.projection} onEconomics={setEconomics} onCredit={setCredit} onConfidence={setConfidence} />
            <StepEconomics page="cost" answers={answers} currency={answers.currency} projection={yearly?.projection} onEconomics={setEconomics} onCredit={setCredit} onConfidence={setConfidence} />
          </>
        )}
        {page === 'story' && (
          <>
            <StepQuestion question="Does this story sound right?" explainer="Change any number until it reads right." example="records x worth each" />
            <ValueCharts useCase={nameOfUseCase(uc)} plan={plan} answers={answers} yearly={yearly} range={plan.review?.anchor} wide />
            <StepStory page="draft" story={story} polish={null} params={params} currency={answers.currency} projection={yearly?.projection} />
            <StepStory page="folds" story={story} params={params} currency={answers.currency} plan={plan} answers={answers} yearly={yearly} onPlan={setPlan} get={get} post={post}
              inspireDatabase={inspireDatabase} warehouseId={warehouseId} macroPage={macroPage} onMacroPage={onMacroPage} onEconomics={setEconomics} onCredit={setCredit} onConfidence={setConfidence} />
            <details data-story-numbers="" className={fold}>
              <summary className={foldTitle}>{`Every number behind the story (${params.length})`}</summary>
              <div className="mt-2"><StepStory page="params" story={story} polish={null} params={params} currency={answers.currency} onValue={setParam} onOwner={setOwner} /></div>
            </details>
          </>
        )}
        {last && (
          <StepSave useCase={nameOfUseCase(uc)} plan={plan} answers={answers} yearly={yearly} calculated={calculated} saved={done}
            accepted={accepted} onAccepted={setAccepted} include={includeDocs} onInclude={setInclude}
            notice={<>{rangeWarn}{preview.status === 'error' && <PlainMessage text={preview.error} role="status" dir="auto" className="text-sm text-error-fg" />}</>}>
            {done && <ValueHistory history={history} busy={busy} onUndo={undo} undoWhy={mayEdit ? '' : 'Only an owner of the use case, or an App manager, can go back to an earlier version.'} />}
          </StepSave>
        )}
        {errorBox}
      </>
    );
  };

  const stepsOn = STEPS.filter((n) => (n !== STEPS[2] || factorsOn) && (n !== STEPS[3] || hasMacro));
  const step = stepsOn.indexOf(mainStepOf(page));
  const liveTotal = money && ready && anyOn && yearly?.total && Number.isFinite(Number(yearly.total.amount)) ? moneyText(yearly.total.unit, yearly.total.amount) : '';
  return (
    <DrawerShell fixed label={dialogTitleFor(nameOfUseCase(uc))} title={<h2 id="calculate-value-title" className="text-base font-bold text-text-primary">{dialogTitleFor(nameOfUseCase(uc))}</h2>} onClose={onClose} closeLabel={done ? 'Dismiss' : 'Close'} closeButtonLabel={done ? 'Dismiss' : 'Close'}
      bodyProps={{ 'data-wizard-body': '', className: 'min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-6 py-1' }} railRef={setRail}
      below={(
        <>
        <div className="mt-2"><FormulaBar plan={plan || NO_PLAN} answers={answers || NO_ANSWERS} yearly={yearly} status={preview.status} steps={pages.map(barStepOf)} current={barStepOf(page)} onEdit={({ step: s }) => { go(pageOfBarStep(s)); setFocusTick((t) => t + 1); }} /></div>
        {rail && createPortal(<ol aria-label="Steps" className="flex flex-wrap gap-x-3 gap-y-1 text-sm md:flex-col md:flex-nowrap md:gap-y-1.5">
          {stepsOn.map((name, k) => (
            <li key={name} aria-current={k === step ? 'step' : undefined} className={`flex items-center gap-1.5 whitespace-nowrap rounded-md border-s-4 px-2 py-1 ${k === step ? 'border-primary-solid bg-bg-subtle font-semibold text-text-primary' : k < step ? 'border-ok text-text-secondary' : 'border-transparent text-text-secondary'}`}>
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-sm ${k === step ? 'border-primary-solid bg-primary-solid text-primary-fg' : k < step ? 'border-ok text-ok' : 'border-border'}`}>{k < step ? <Check size={14} aria-hidden="true" /> : k + 1}</span><StepIcon index={STEPS.indexOf(name)} />{name}
            </li>
          ))}
        </ol>, rail)}
        </>
      )}
      footer={(
        <div data-wizard-footer="" className="contents">
          <span data-preview-state={preview.status} className="me-auto min-h-[34px] truncate text-sm leading-[34px] text-text-secondary">{footerBusy || calcWaiting ? <BusyNote inline text="Calculating..." size={14} /> : footerNote}</span>
          {trail.length > 0 && !(last && busy) && <button data-variant="secondary" type="button" className={btn} onClick={back}>Back</button>}
          {last ? (
            done ? <button data-variant="secondary" type="button" onClick={onClose} className={primary}>Close</button>
              : <button data-variant="secondary" type="button" disabled={!accepted || busy} onClick={acceptAndSave} aria-describedby={accepted ? undefined : 'story-tick-hint'} className={primary}>{busy ? 'Saving...' : 'Accept and save'}{busy && <Loader2 size={14} className="ms-1.5 inline animate-spin" aria-hidden />}</button>
          ) : (
            <>
              <button data-variant="secondary" type="button" disabled={calcOff} title={calcWhy} onClick={calculateNow} className={btn}>Calculate now</button>
              {!last && <button data-variant="secondary" type="button" disabled={nextOff} onClick={onNext} className={primary}>Next</button>}
            </>
          )}
        </div>
      )}>
      {/* REQ-608 F1: the frame is fixed; header, steps and footer stay in view and only this body scrolls. */}
      <div className="flex min-h-full flex-col gap-4 lg:flex-row">
      <div className={`min-w-0 flex-1 space-y-2${page === 'data' || last || page.startsWith('driver:') ? ' flex min-h-full flex-col' : ''}`}>
        <div key={`${page}${(page === 'data' ? facts : ready) ? '' : ':wait'}`} className={`tab-panel-enter ${page === 'story' ? 'space-y-1' : 'space-y-2'}${page === 'data' || last || page.startsWith('driver:') ? ' flex flex-1 flex-col' : ''}`}>{body()}</div>
        {measure && <div hidden={page !== 'data'}><MeasureSettings measure={measure} collapsed /></div>}
      </div>
      <aside data-value-side-box="" aria-label="Value so far" className="h-fit shrink-0 rounded-lg border border-border bg-surface px-4 py-3 text-center lg:sticky lg:top-0 lg:w-48">
        <p className="text-sm uppercase tracking-wide text-text-secondary">Value so far</p>
        {liveTotal ? <p data-live-amount="" className="text-2xl font-bold text-text-primary">{liveTotal}</p> : <p data-live-amount="" className="text-sm text-text-secondary">{money ? 'No value yet' : 'Pick the records first'}</p>}
        {liveTotal && <p className="text-sm text-text-secondary">per year</p>}
        <div role="progressbar" aria-label="Step progress" aria-valuemin={1} aria-valuemax={stepsOn.length} aria-valuenow={step + 1} className="mt-2 h-2 overflow-hidden rounded bg-bg-subtle"><i className="block h-full bg-primary-solid" style={{ width: `${((step + 1) / stepsOn.length) * 100}%` }} /></div>
        <p className="mt-1 text-sm text-text-secondary">{`Step ${step + 1} of ${stepsOn.length}`}</p>
      </aside>
      </div>
    </DrawerShell>
  );
}
