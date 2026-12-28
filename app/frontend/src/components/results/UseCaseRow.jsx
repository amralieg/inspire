import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Archive, ArchiveRestore, FileText, Heart, Sparkles, Star, ArrowRight, Loader2, Check } from 'lucide-react';
import MoreMenu from '../ui/MoreMenu';
import InspireScoreBadge from '../InspireScoreBadge';
import ValueBox from '../ValueBox';
import { estimatedText } from '../ValueEstimateLine';
import { ValueRowLine } from '../ValueBadge';
import TierBadge from '../TierBadge';
import QualityBarChip, { QualityBarReason } from '../QualityBarChip';
import { UseCaseNameTitle, UseCaseRenameButton } from '../UseCaseNameEditor';
import { useUseCaseRename, NAME_TEXT_CLASS } from '../../lib/useCaseRename';
import { bestOfBestLabel, valueEstimateOf } from '../../lib/v130UseCase';
import { KIND_INFORMATIONAL_LABEL, kindChipStyle } from '../../lib/useCaseKind';
import PendingChips from './PendingChips';
import { domainOfUc } from '../../lib/reviewFigures';
import { useMvpGate } from '../MvpAgreementDialog';
import DomainIcon from '../DomainIcon';
import { SharedFindingNote } from '../../pages/RunsPage';
import { shownYearly } from '../../lib/valueWizard';
import { cardTitlesOfUseCase, fieldOf, nameOfUseCase, inspireScoreFromUc, trackingIdOf } from '../../lib/useCaseFields';

// REQ-511 / REQ-512 / REQ-516 (wireframe A7): the Review list row, a compact old card. One grid shared with the header in ResultsPage (ROW_GRID), so the columns line up:
// tick | # | favourite | card (name, badges, statement, chips, domain) | Build MVP over Strategy Docs (two header columns) | score box | value box | archive.
// Clicking the row (outside its buttons) opens the reader.
export const ROW_GRID = 'grid grid-cols-[22px_30px_22px_minmax(0,1fr)_66px_66px_120px_120px_28px] items-center gap-3 max-md:grid-cols-[repeat(12,minmax(0,1fr))] max-md:gap-x-2 max-md:gap-y-2';
export const ROW_CHUNK = 20; // REQ-806: rows that are full from the first paint
export const LIGHT_CHUNK = 60; // REQ-806: light rows per chunk element, independent of how many become full per task
export const ROW_STEP = 60; // at most this many rows become full per task
const STEP_MS = 120; // REQ-806: a step whose own render and layout took under this budget doubles the next step, one over four times it halves it (half the 1 s long task), so a slow CPU takes more, shorter steps and time spent in other tasks never shrinks a step
const QUIET_MS = 1500;
let lastInput = 0;
let watching = false;
const watchInput = () => {
  if (watching || typeof window === 'undefined') return;
  watching = true;
  const mark = () => { lastInput = performance.now(); };
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart'].forEach((e) => window.addEventListener(e, mark, { capture: true, passive: true }));
};
// Below 768px the row stacks: tick, favourite, # and archive on top, then the whole card, Build MVP beside Strategy Docs, and the score beside the value box.

const BTN = 'inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border px-2 text-xs font-semibold whitespace-nowrap transition-smooth disabled:opacity-60';
// Dark mode keeps the light red under white text (white on the dark-mode primary is 3.3:1).
const BTN_PRIMARY = `${BTN} border-primary-solid bg-primary-solid text-white hover:bg-primary-solid-hover`;
const BTN_OUTLINE = `${BTN} border-border bg-surface text-text-primary hover:bg-bg-subtle`;
const BTN_LINK = 'inline-flex min-h-6 w-full items-center justify-center gap-1.5 rounded-md px-2 text-xs font-semibold whitespace-nowrap text-text-secondary underline-offset-2 hover:text-text-primary hover:underline disabled:opacity-60';
const CHIP = 'inline-flex items-center gap-1 text-caption font-semibold px-2 py-0.5 rounded-md border shrink-0 leading-none';

// What the Build MVP cell says and does, by the MVP state (D4: the status column is gone, the label carries it).
export function buildCell(status, { onImplement, onOpenMvp }) {
  const kind = status?.kind;
  if (kind === 'mvp' && status.group === 'in_progress') return { label: 'Building…', busy: true, run: onOpenMvp || null };
  if (kind === 'mvp' && status.group === 'failed') return { label: 'Rebuild MVP', run: onImplement || null };
  if (kind === 'mvp') return { label: 'Open MVP', run: onOpenMvp || onImplement || null, primary: true };
  return { label: 'Build MVP', run: onImplement || null, red: true };
}

function UseCaseRow({
  uc, index, tier = '', selection = null, isFavorite = false, onToggleFavorite, onRename, onReadOnly, implementStatus = null, onImplement, onOpenMvp,
  onGenerateDocs, docsMade = false, pendingKinds = [], assetLinks = [], yearly = null, valueReview = null, valueSummary = null, useCaseValue = null, canCalculate = false, calculating = false, valueWhy = '', estimate = null, valueRetry = null, onCalculate, onEdit, onManual, onHistory, onOpen, open = false, rowAttrs = {}, isArchived = false, onToggleArchive, sharedCards = [], sessionId = '', onOpenCard,
}) {
  const { title: titleProp, subtitle } = cardTitlesOfUseCase(uc, index);
  // The saved name shows at once; a refreshed use case takes over when its own name changes.
  const [saved, setSaved] = useState(null);
  useEffect(() => { setSaved(null); }, [titleProp]);
  const title = saved ?? titleProp;
  const rename = useUseCaseRename(title, onRename ? async (name) => { await onRename(name); setSaved(name); } : undefined, onReadOnly);
  const v130 = uc._v130 || null;
  const str = (v) => (v == null ? '' : String(v).trim());
  const domainParts = [domainOfUc(uc), str(uc.Subdomain)].filter(Boolean);
  const technique = str(fieldOf(uc, 'Analytics Technique', 'analytics_technique'));
  const kind = v130?.kind || null;
  // REQ-562: once documents exist the same button offers to make them again.
  const docsLabel = docsMade ? 'Update Strategy Docs' : 'Strategy Docs';
  const mvpGate = useMvpGate();
  const build = buildCell(implementStatus, { onImplement, onOpenMvp });
  const runBuild = build.primary && build.run ? mvpGate.gate(build.run) : build.run;
  const BuildIcon = build.busy ? Loader2 : build.primary ? ArrowRight : Sparkles;
  // The Calculate box is replaced by the value box once a value is saved, so the dialog hands focus back to the row, which stays.
  const rowRef = useRef(null);
  const calculate = () => { rowRef.current?.focus({ preventScroll: true }); onCalculate?.(); };
  const openRow = (e) => {
    if (e.target.closest('button, input, a, textarea, select, [role="button"]')) return;
    onOpen?.();
  };

  return (
    <div
      ref={rowRef} data-use-case-row="" {...rowAttrs} data-open={open ? '' : undefined} tabIndex={0}
      onClick={openRow}
      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onOpen?.(); } }}
      className={`${ROW_GRID} cursor-pointer rounded-xl border bg-surface px-2.5 py-2.5 shadow-sm transition-smooth hover:border-db-red/30 hover:shadow-md focus-visible:outline-2 focus-visible:outline-db-red-fg scroll-mt-10 ${open ? 'border-db-red/60 bg-db-red-50' : 'border-border/70'}`}
    >
      <div className="max-md:col-span-1 max-md:col-start-1 max-md:row-start-1">
        {selection && (
          <input type="checkbox" data-use-case-select="" className="max-md:h-6 max-md:w-6" aria-label={`Select ${title}`} checked={Boolean(selection.checked)} onChange={(e) => selection.onChange(e.target.checked)} />
        )}
      </div>
      <div className="text-[13px] font-bold tabular-nums text-text-tertiary max-md:col-start-3 max-md:row-start-1">{index + 1}</div>
      <div className="max-md:col-start-2 max-md:row-start-1">
        <button data-variant="secondary" type="button" onClick={(e) => { e.stopPropagation(); onToggleFavorite?.(); }} aria-pressed={isFavorite}
          title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          className={`inline-flex h-6 w-6 items-center justify-center transition-smooth ${isFavorite ? 'text-db-red-fg' : 'text-text-tertiary hover:text-db-red-fg'}`}>
          <Heart size={16} className={isFavorite ? 'fill-current' : ''} />
        </button>
      </div>
      <div className="min-w-0 max-md:col-span-12">
        {rename.editing ? <UseCaseNameTitle text={title} rename={rename} /> : (
          <div className="flex min-w-0 items-start gap-1">
            <h3 data-row-name="" dir="auto" title={title} onDoubleClick={(e) => { if (rename.canRename) { e.stopPropagation(); rename.start(e); } }} className={`${NAME_TEXT_CLASS} min-w-0 break-words max-md:flex-1`}>{title}</h3>
            <UseCaseRenameButton text={title} rename={rename} />
          </div>
        )}
        <>
        <div className="mt-1 flex min-w-0 flex-wrap gap-1.5 [&>*]:min-w-0 [&>*]:max-w-full">
          {v130?.bestOfBest && (
            <span className={`${CHIP} border-warning/35 bg-warning-bg uppercase tracking-wide text-warning-fg`} title={bestOfBestLabel(v130.bestOfBest)}>
              <Star size={14} className="fill-current" />Best of Best{v130.bestOfBest.rank ? ` #${v130.bestOfBest.rank}` : ''}
            </span>
          )}
          <TierBadge tier={tier} />
          <QualityBarChip uc={uc} />
        </div>
        <QualityBarReason uc={uc} className="line-clamp-1 text-xs leading-4" />
        {subtitle && <p data-row-statement="" dir="auto" title={subtitle} className="mt-1 line-clamp-2 text-[13.5px] leading-[19px] text-text-secondary">{subtitle}</p>}
        <div className="mt-1.5 flex min-w-0 flex-nowrap gap-1.5 overflow-hidden [&>*]:min-w-0 [&>*]:max-w-full [&>*]:shrink">
          {kind && (
            <span data-kind-chip={kind.id} data-kind-family={kind.family} className={`${CHIP} border-border text-text-primary`} style={kindChipStyle(kind.color)} title={`${kind.familyLabel}: ${kind.question}`}>
              <span className="truncate">{kind.familyLabel} · {kind.label}</span>
            </span>
          )}
          {kind?.informational && <span data-kind-informational="" className={`${CHIP} border-border bg-bg-subtle text-text-secondary`}><span className="truncate">{KIND_INFORMATIONAL_LABEL}</span></span>}
          {kind && technique && <span data-technique-chip={technique} dir="auto" title={technique} className={`${CHIP} border-border text-text-secondary`} style={kindChipStyle(kind.color)}><span className="truncate">{technique}</span></span>}
        </div>
        <PendingChips kinds={pendingKinds} />
        {(uc.merged_into || uc.cross_domain) && (
          <div className="mt-1"><SharedFindingNote card={{ id: trackingIdOf(uc), merged_into: uc.merged_into, cross_domain: uc.cross_domain }} cards={sharedCards} sessionId={sessionId} onOpenCard={onOpenCard} /></div>
        )}
        {domainParts.length > 0 && (
          <p data-row-domain="" className="mt-1 flex items-center gap-1 truncate text-xs leading-4 text-text-tertiary">
            <DomainIcon domain={domainParts[0]} size={14} />
            {domainParts.map((part, i) => <span key={i}>{i > 0 && ' · '}<bdi>{part}</bdi></span>)}
          </p>
        )}
        {useCaseValue && <ValueRowLine atStake={useCaseValue.at_stake} saved={useCaseValue.saved} measured={useCaseValue.measured} className="mt-1" />}
        </>
      </div>
      <div className="col-span-2 flex flex-col items-center gap-1.5 max-md:col-span-12 max-md:flex-row max-md:items-start">
        <button data-variant={(build.primary || build.red) && index === 0 ? "primary" : "secondary"} type="button" disabled={!build.run} onClick={(e) => { e.stopPropagation(); runBuild?.(); }} className={`${(build.primary || build.red) && index === 0 ? BTN_PRIMARY : BTN_OUTLINE} md:w-full max-w-[144px] max-md:max-w-none max-md:flex-1`}>
          <BuildIcon size={14} className={build.busy ? 'animate-spin' : ''} aria-hidden />{build.label}
        </button>
        {mvpGate.dialog && <span onClick={(e) => e.stopPropagation()}>{mvpGate.dialog}</span>}
        <div className="flex w-full max-w-[144px] flex-col items-stretch gap-1 max-md:max-w-none max-md:flex-1">
          {/* results#17: Strategy Docs is a visible outlined button on every row; More holds only the asset links, and only when there are two or more. */}
          <button data-variant="secondary" type="button" disabled={!onGenerateDocs} onClick={(e) => { e.stopPropagation(); onGenerateDocs?.(); }} className={`${BTN_OUTLINE} max-w-[144px]`}>
            <FileText size={14} aria-hidden />{docsLabel}
          </button>
          {assetLinks.length === 1 && (
            <button data-variant="secondary" type="button" onClick={(e) => { e.stopPropagation(); window.open(assetLinks[0].url, '_blank', 'noopener,noreferrer'); }} className={BTN_LINK}>{assetLinks[0].label}</button>
          )}
          {assetLinks.length > 1 && (
            <div data-row-more="" className="flex justify-center" onClick={(e) => e.stopPropagation()}>
              <MoreMenu label="More" items={assetLinks.map((link) => ({ label: link.label, onSelect: () => window.open(link.url, '_blank', 'noopener,noreferrer') }))} />
            </div>
          )}
          {docsMade && <span data-docs-made="" className="inline-flex items-center justify-center gap-1 text-caption font-medium text-success-fg"><Check size={14} aria-hidden />Docs made</span>}
        </div>
      </div>
      <div className="flex self-start justify-center max-md:col-span-6 max-md:justify-start max-md:pb-3"><InspireScoreBadge row score={uc.inspire_match_score ?? inspireScoreFromUc(uc)} match={uc.inspire_match_score != null} /></div>
      <div className="flex self-start justify-center max-md:col-span-6 max-md:justify-end max-md:pb-3"><ValueBox inset yearly={shownYearly(yearly, valueReview)} summary={valueSummary} canCalculate={canCalculate} calculating={calculating} onCalculate={calculate} onEdit={onEdit} onManual={onManual} onHistory={onHistory} reason={(() => { const est = valueEstimateOf(uc); return est?.measured ? valueWhy : estimatedText(estimate) || (est ? est.text : valueWhy); })()} onRetry={valueRetry} /></div>
      <div className="flex justify-end max-md:col-start-12 max-md:row-start-1">
        {typeof onToggleArchive === 'function' && (
          <button data-variant="secondary" type="button" data-row-archive={isArchived ? 'archived' : 'active'} onClick={(e) => { e.stopPropagation(); onToggleArchive(); }}
            aria-label={isArchived ? 'Move this row back to Active' : 'Move this row to Archived'} title={isArchived ? 'Unarchive: move it back to Active' : 'Archive: hide it from the Active list'}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center text-text-tertiary transition-smooth hover:text-text-primary">
            {isArchived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
          </button>
        )}
      </div>
    </div>
  );
}

// A row redraws only when a value it shows changes: plain objects and arrays compare one level deep, handlers by presence (the parent hands over ones that call the newest).
const SHOWN = ['uc', 'index', 'tier', 'selection', 'isFavorite', 'onToggleFavorite', 'onRename', 'onReadOnly', 'implementStatus', 'onImplement', 'onOpenMvp', 'onGenerateDocs', 'docsMade', 'pendingKinds', 'assetLinks', 'yearly', 'valueReview', 'valueSummary', 'useCaseValue',
  'canCalculate', 'calculating', 'valueWhy', 'estimate', 'valueRetry', 'onCalculate', 'onEdit', 'onManual', 'onHistory', 'onOpen', 'open', 'rowAttrs', 'isArchived', 'onToggleArchive', 'sharedCards', 'sessionId', 'onOpenCard'];
const same = (a, b) => Object.is(a, b) || (a && b && typeof a === 'object' && typeof b === 'object' && a.constructor === b.constructor && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => Object.is(a[k], b[k])));
export const rowPropsSame = (prev, next) => SHOWN.every((k) => (typeof prev[k] === 'function' || typeof next[k] === 'function' ? typeof prev[k] === typeof next[k] : k === 'uc' ? prev[k] === next[k] : same(prev[k], next[k])));
export default memo(UseCaseRow, rowPropsSame);

// REQ-806: the rows of a long list that are not yet near the viewport are only their number and title (the same title element). A memoized chunk of them is not rebuilt when the page renders again.
// A light row opens its reader like a full row (click, Enter or Space); opening it makes it a full row.
// REQ-806 (W63): a chunk is one element (display: contents, so the rows stay in the list's flow) whose rows are plain DOM built in a layout effect: Show all 600 builds about 580 of them in its click task, and as React elements they were the largest part of a 1.1 s task.
const LIGHT_ROW = 'flex cursor-pointer items-center gap-3 rounded-xl border bg-surface px-2.5 py-2.5 shadow-sm mb-1.5';
const LIGHT_NO = 'w-[52px] shrink-0 text-end text-[13px] font-bold tabular-nums text-text-tertiary';
const LIGHT_NAME = `${NAME_TEXT_CLASS} min-w-0 break-words`;
export const LightRows = memo(function LightRows({ rows, onOpen }) {
  const box = useRef(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const frag = document.createDocumentFragment();
    rows.forEach(({ uc, index, rowAttrs }) => {
      const row = document.createElement('div');
      row.setAttribute('data-use-case-row', '');
      row.setAttribute('data-row-light', '');
      Object.entries(rowAttrs).forEach(([k, v]) => { if (v !== undefined && v !== null) row.setAttribute(k, String(v)); });
      row.tabIndex = 0;
      row.className = LIGHT_ROW;
      row.style.contentVisibility = 'visible';
      const no = document.createElement('span');
      no.className = LIGHT_NO;
      no.textContent = String(index + 1);
      const name = document.createElement('h3');
      name.setAttribute('data-row-name', '');
      name.dir = 'auto';
      name.className = LIGHT_NAME;
      name.textContent = nameOfUseCase(uc) || `Use Case ${index + 1}`;
      row.append(no, name);
      frag.append(row);
    });
    el.replaceChildren(frag);
  }, [rows]);
  const rowOf = (e) => e.target.closest?.('[data-row-light]');
  const onClick = (e) => { const row = rowOf(e); if (row) onOpen?.(row.dataset.rowKey); };
  const onKeyDown = (e) => {
    if (!e.target.matches?.('[data-row-light]') || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    onOpen?.(e.target.dataset.rowKey);
  };
  return <div ref={box} data-light-rows="" className="contents [&:last-child>:last-child]:mb-0" onClick={onClick} onKeyDown={onKeyDown} />;
});

// REQ-806 (W63): the first ROW_CHUNK rows are full, the rest are light rows. Once the list has been quiet for 1.5 s the others become full a few at a time, each step one task (REQ-619 d: a click, scroll or filter is answered between steps) sized by STEP_MS, so a 600 row list never holds the page for one long task and the opening click is answered first.
// REQ-619: a new filter, search or sort starts the full rows over at one chunk. Each new list (A, B, then A again is three lists) gets a new generation, and a limit counts only for the generation it was stepped in.
// REQ-806: the step state lives here, not in the page, so a step renders only this list: the page's filter, sort and figures are not run again,.
export function UseCaseList({ ucs, keys, openKey, renderRow, rowAttrsOf, onOpen }) {
  const sig = ucs.map((uc) => keys.get(uc)).join('|');
  const listGen = useRef({ sig, gen: 0 }).current;
  if (listGen.sig !== sig) { listGen.sig = sig; listGen.gen += 1; }
  const { gen } = listGen;
  const [shown, setShown] = useState({ gen, limit: ROW_CHUNK });
  const fullRows = shown.gen === gen ? shown.limit : ROW_CHUNK;
  const step = useRef({ n: 2 }).current;
  useEffect(() => { if (openKey) lastInput = performance.now(); }, [openKey]);
  useEffect(() => {
    if (fullRows >= ucs.length) return undefined;
    watchInput();
    let timer;
    const run = () => {
      const idle = performance.now() - lastInput;
      if (idle < QUIET_MS) { timer = setTimeout(run, QUIET_MS - idle); return; }
      const t = performance.now();
      flushSync(() => setShown((r) => ({ gen, limit: (r.gen === gen ? r.limit : ROW_CHUNK) + step.n })));
      document.body.getBoundingClientRect();
      const ms = performance.now() - t;
      step.n = ms < STEP_MS ? Math.min(ROW_STEP, step.n * 2) : ms > 4 * STEP_MS ? Math.max(1, step.n >> 1) : step.n;
    };
    timer = setTimeout(run, fullRows === ROW_CHUNK ? QUIET_MS : 0);
    return () => clearTimeout(timer);
  }, [fullRows, gen, ucs.length, step]);
  const lightChunks = useRef(new Map()).current;
  const out = []; let run = [];
  const flush = () => {
    if (!run.length) return;
    const id = run[0].rowAttrs['data-row-key'];
    const hit = lightChunks.get(id);
    const same = hit && hit.length === run.length && hit.every((r, i) => r.uc === run[i].uc && r.index === run[i].index);
    if (!same) lightChunks.set(id, run);
    out.push(<LightRows key={`light:${id}`} rows={same ? hit : run} onOpen={onOpen} />);
    run = [];
  };
  ucs.forEach((uc, idx) => {
    const key = keys.get(uc);
    if (idx >= fullRows && key !== openKey) { if ((idx - ROW_CHUNK) % LIGHT_CHUNK === 0) flush(); run.push({ uc, index: idx, rowAttrs: { ...rowAttrsOf(uc), 'data-row-key': key } }); return; }
    flush();
    out.push(renderRow(uc, idx, key));
  });
  flush();
  return out;
}
