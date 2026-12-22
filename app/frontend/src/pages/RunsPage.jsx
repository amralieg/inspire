import { useCallback, useEffect, useMemo, useState } from 'react';
import { ListChecks } from 'lucide-react';
import BusyNote from '../components/BusyNote';
import { archiveRun, cancelRun, deferRun, deleteRun, listRuns, moveRun, promptCacheText, restoreRun, runAssets, startRun } from '../lib/runPlanClient';
import ModalDialog from '../components/ModalDialog';
import Button from '../components/ui/Button';
import UiPageHeader from '../components/ui/PageHeader';
import { PlainMessage } from '../components/TechnicalDetails';
import { FRAME } from '../lib/layout';
import { makeApiFetch } from '../lib/apiClient';
import { useValueRead } from '../lib/useValueLedger';
import { valueQuery } from '../lib/valueLedger';
import { anyRunValue, runValueIn } from '../lib/valueFooter';
import { RunValueLine } from '../components/ValueTotalsPanel';
import { usePortfolio } from '../components/PortfolioCards';
import ValueDisclaimer from '../components/ValueDisclaimer';
import { pollEvery } from '../lib/visiblePoll';
import RunPane from '../components/RunPane';
import RunDownloadMenu from '../components/results/RunDownloadMenu';

// REQ-587 G5/G6: the runs of a session. The queue (two running at a time, a failed or cancelled run frees its slot) lives in the backend; this page shows states.
const POLL_MS = 5000;
const STATE_LABEL = { running: 'Running', queued: 'Queued', deferred: 'Deferred', done: 'Done', failed: 'Failed', cancelled: 'Cancelled', planned: 'Planned', archived: 'Archived' };
// RUN-1: the backend's label (Running, Enqueued, Completed, Archived...) is what the person reads; an older answer without one keeps the state's name.
const stateOf = (r) => (r.status === 'archived' || r.label === 'Archived' ? 'archived' : r.status);
// A run sits in a section by its state; with Show archived off no archived row shows, even before the list read without them answers.
export const inSection = (section, showArchived) => (r) => section.states.includes(stateOf(r)) && (showArchived || stateOf(r) !== 'archived');
const labelOf = (r) => r.label || STATE_LABEL[stateOf(r)] || r.status;
const FINISHED = ['done', 'failed', 'cancelled'];
const SECTIONS = [
  { id: 'running', title: 'Running', states: ['running'], labelled: true },
  { id: 'queued', title: 'Queued', states: ['queued', 'planned'], labelled: true },
  { id: 'deferred', title: 'Not running (Deferred)', states: ['deferred'], tab: 'deferred' },
  { id: 'finished', title: 'Finished', states: FINISHED },
  { id: 'archived', title: 'Archived', states: ['archived'] },
];
// REQ-648: Active holds running, queued and finished runs; Deferred holds the runs the person left unticked.
const TABS = [{ id: 'active', label: 'Active' }, { id: 'deferred', label: 'Deferred' }];
const STATE_TONE = { failed: 'text-error-fg', cancelled: 'text-text-secondary', done: 'text-success-fg' };

function progressOf(run) {
  const p = run.progress || {};
  const total = Number(p.total) || 0;
  const done = Number(p.done) || 0;
  const pct = Number.isFinite(Number(p.percent)) ? Number(p.percent) : total ? Math.round((done / total) * 100) : 0;
  return { done, total, pct: Math.max(0, Math.min(100, pct)) };
}

function RunRow({ run, settings, value, mvpsLive, useCases, busy, onOpen, onPick, onStart, onCancel, onDefer, onMove, onArchive, onRestore, onDelete }) {
  const { done, total, pct } = progressOf(run);
  const missing = Array.isArray(run.missing_tables) ? run.missing_tables : [];
  const state = stateOf(run);
  const live = state === 'running' || state === 'queued' || state === 'deferred' || state === 'planned';
  return (
    <li data-run-row={run.plan_id} tabIndex={0} onClick={(e) => onPick(run, !e.target.closest('button'))} className="cursor-pointer grid grid-cols-[minmax(0,1fr)_10rem_repeat(3,6rem)] items-center max-md:grid-cols-3 gap-3 rounded-lg border border-border px-3 py-2 text-[12px]">
      <span className="min-w-0 flex-1 max-md:col-span-3">
        <span className="block font-semibold text-text-primary">{run.domain || run.plan_id}{run.business_name ? <span data-run-business="" className="font-normal text-text-secondary"> · {run.business_name}</span> : null}</span>
        <span className={`block ${STATE_TONE[state] || 'text-text-secondary'}`}>{labelOf(run)}</span>
        {useCases > 0 && <span data-run-stats="" className="block text-text-secondary">{`${useCases} use case${useCases === 1 ? '' : 's'}${mvpsLive == null ? '' : ` · ${mvpsLive} MVP${mvpsLive === 1 ? '' : 's'} live`}`}</span>}
        {state === 'done' && settings?.inspireDatabase && settings?.warehouseId && <span className="mt-1 block"><RunDownloadMenu sessionId={run.session_id} session={{ session_id: run.session_id, business_name: run.business_name }} settings={settings} label={`Download run ${run.domain || run.plan_id}`} /></span>}
        {state === 'failed' && run.reason && <span data-run-reason="" className="block text-text-secondary">{run.reason}</span>}
        {state === 'queued' && (
          <span data-queue-actions="" className="mt-1 flex gap-1" onClick={(e) => e.stopPropagation()}>
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => onDefer(run)}>Remove from queue</Button>
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => onMove(run, 'up')}>Move up</Button>
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => onMove(run, 'later')}>Move later</Button>
          </span>
        )}
        {run.cache && <span data-prompt-cache="" className="block text-text-secondary">{promptCacheText(run.cache)}</span>}
        {missing.length > 0 && (
          <span data-run-missing="" className="block text-warning-fg">
            Missing tables: {missing.map((t) => <code key={t} className="me-1">{t}</code>)}
          </span>
        )}
      </span>
      <span className="flex flex-col gap-1 max-md:col-span-3">
        <span
          role="progressbar" aria-label={`Progress of ${run.domain || run.plan_id}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
          className="h-1.5 w-full overflow-hidden rounded-full bg-bg-subtle"
        >
          <span className="block h-full bg-primary-solid" style={{ width: `${pct}%` }} />
        </span>
        <span className="text-text-secondary">{total ? `${done} of ${total}` : live ? 'No progress yet' : state === 'done' ? 'Finished' : ''}</span>
        <RunValueLine value={value} mvpsLive={mvpsLive} useCases={useCases} compact />
      </span>
      {/* REQ-608 runs#23/#24: three fixed action slots, Open then Cancel then the one filled action on the right. */}
      <Button variant="secondary" size="sm" className="md:col-start-3 w-full" onClick={() => onOpen?.(run)}>Open</Button>
      {live && state !== 'queued' && <Button variant="danger" size="sm" className="md:col-start-4 w-full" disabled={busy} onClick={() => onCancel(run)}>Cancel</Button>}
      {(state === 'deferred' || state === 'failed') && (
        <Button size="sm" className="md:col-start-5 w-full" disabled={busy || missing.length > 0} onClick={() => onStart(run)}>{state === 'failed' ? 'Run again' : 'Start'}</Button>
      )}
      {/* RUN-2: archive a finished run, restore an archived one, delete any run that is not running or queued; none of them removes what the run built. */}
      <span className="md:col-start-3 md:col-span-3 flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
        {FINISHED.includes(state) && <Button variant="secondary" size="sm" disabled={busy} onClick={() => onArchive(run)}>Archive</Button>}
        {state === 'archived' && <Button variant="secondary" size="sm" disabled={busy} onClick={() => onRestore(run)}>Restore</Button>}
        {state !== 'running' && state !== 'queued' && state !== 'planned' && <Button variant="danger" size="sm" disabled={busy} onClick={() => onDelete(run)}>Delete</Button>}
      </span>
    </li>
  );
}

const List = ({ title, items }) => (
  <>
    <div className="text-caption text-text-secondary">{title} ({items.length})</div>
    <ul className="mb-3 ps-4 text-[12px]">{items.map((t) => <li key={t} className="break-all">{t}</li>)}</ul>
  </>
);

// One panel of one size (the same in every state): what the run covers and the one action its state allows.
function RunDetail({ run, busy, onOpen, onStart, onDefer, onCancel }) {
  const box = 'flex h-[470px] w-[360px] shrink-0 flex-col max-md:w-full rounded-lg border border-border p-4 text-[12px]';
  if (!run) return <aside className={`${box} items-center justify-center text-center text-text-secondary`}>Open a run to see what it covers.</aside>;
  const state = run.status;
  const subs = Array.isArray(run.subdomains) ? run.subdomains : [];
  const missing = (run.missing_tables || []).length > 0;
  const action = state === 'queued' ? <Button size="sm" disabled={busy} onClick={() => onDefer(run)}>Do not run</Button>
    : state === 'deferred' ? <Button size="sm" disabled={busy || missing} onClick={() => onStart(run)}>Run</Button>
    : state === 'running' ? <Button size="sm" variant="danger" disabled={busy} onClick={() => onCancel(run)}>Cancel</Button>
    : state === 'done' || state === 'failed' ? <Button size="sm" onClick={() => onOpen?.(run)}>Open</Button> : null;
  return (
    <aside data-run-detail={run.plan_id} className={box}>
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="flex items-center justify-between gap-2"><b className="text-sm text-text-primary">{run.domain || run.plan_id}</b><span className={STATE_TONE[state] || 'text-text-secondary'}>{STATE_LABEL[state] || state}</span></div>
        <p className="mb-3 mt-2 text-text-secondary">{run.reason || 'No description.'}</p>
        <div className="text-caption text-text-secondary">Domain</div>
        <p className="mb-3">{[run.domain, ...subs].filter(Boolean).join(' : ')}</p>
        <List title="Core tables" items={run.core_tables || []} />
        <List title="Context tables" items={run.context_tables || []} />
      </div>
      <div className="flex justify-end border-t border-border pt-3">{action}</div>
    </aside>
  );
}

// RUN-2: the delete confirmation lists what the run built and says it stays.
function DeleteRunDialog({ run, assets, busy, onConfirm, onClose }) {
  const groups = [['Apps', assets?.apps], ['Dashboards', assets?.dashboards], ['Genie spaces', assets?.genie]].filter(([, l]) => (l || []).length);
  return (
    <ModalDialog titleId="delete-run-title" title={`Delete ${run.domain || run.plan_id}?`} onClose={onClose}
      footer={<><Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button><Button variant="danger" size="sm" disabled={busy} onClick={onConfirm}>Delete</Button></>}>
      <p className="text-[12px] text-text-secondary">This removes the run and its use case rows. What the run built is NOT removed.</p>
      {assets == null ? <BusyNote inline className="text-[12px] text-text-secondary" text="Reading what this run built..." />
        : groups.length ? groups.map(([title, list]) => <List key={title} title={title} items={list} />)
          : <p className="text-[12px] text-text-secondary">This run built no apps, dashboards or Genie spaces.</p>}
    </ModalDialog>
  );
}

// RC7W-W1b-12: no runs yet says so and offers the way to make one.
export function RunsEmpty({ onStart }) {
  return (
    <div data-runs-empty="" className="flex flex-col items-start gap-2 text-[12px] text-text-secondary">
      <p>No runs yet.</p>
      {onStart && <Button size="sm" onClick={onStart}>Start New Discovery</Button>}
    </div>
  );
}

export default function RunsPage({ settings, sessionId = '', onOpen, onOpenRun, onStart }) {
  const [runs, setRuns] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [openId, setOpenId] = useState('');
  const [paneId, setPaneId] = useState('');
  const [tab, setTab] = useState('active');
  const [loaded, setLoaded] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [assets, setAssets] = useState(null);
  const ctx = useMemo(() => ({
    token: settings?.token, databricksHost: settings?.databricksHost, inspireDatabase: settings?.inspireDatabase, warehouseId: settings?.warehouseId, includeArchived: showArchived,
  }), [settings?.token, settings?.databricksHost, settings?.inspireDatabase, settings?.warehouseId, showArchived]);

  const apiFetch = useMemo(() => makeApiFetch({ token: settings?.token, databricksHost: settings?.databricksHost }), [settings?.token, settings?.databricksHost]);
  const totals = useValueRead(apiFetch, ctx.inspireDatabase && ctx.warehouseId ? `/api/inspire/value/totals?${valueQuery(ctx.inspireDatabase, ctx.warehouseId)}` : '');
  const { portfolio } = usePortfolio(apiFetch, ctx.inspireDatabase, ctx.warehouseId); // F18: the live MVPs the Results header counts
  const valueOf = (sid) => { const v = runValueIn(totals, sid); return v ? { ...v, n_docs: portfolio?.sessions?.[String(sid)]?.docs } : null; }; // REQ-594k: the row's hours count the run's documents like the Results header
  const refresh = useCallback(async () => {
    try { setRuns(await listRuns(sessionId, ctx)); setError(''); } catch (e) { setError(e?.message || 'The runs could not be read.'); }
    setLoaded(true);
  }, [sessionId, ctx]);
  useEffect(() => {
    refresh();
    return pollEvery(refresh, POLL_MS);
  }, [refresh]);

  const act = (call) => async (run) => {
    setBusy(run.plan_id);
    try {
      const answer = await call(run.plan_id, { ...ctx, sessionId: run.session_id });
      // The answer carries the new state: a Start while 2 run says Queued.
      if (answer?.status) setRuns((list) => list.map((r) => (r.plan_id === run.plan_id ? { ...r, status: answer.status } : r)));
      await refresh();
    } catch (e) { setError(e?.message || 'That did not work.'); }
    setBusy('');
  };
  const start = act(startRun);
  const move = (run, direction) => act((id, c) => moveRun(id, direction, c))(run);
  const cancel = act(cancelRun);
  const defer = act(deferRun);
  const archive = act(archiveRun);
  const restore = act(restoreRun);
  const confirmDelete = async () => { const run = deleting; await act(deleteRun)(run); setDeleting(null); };
  const askDelete = async (run) => {
    setDeleting(run); setAssets(null);
    try { setAssets(await runAssets(run.plan_id, ctx)); } catch { setAssets({}); }
  };
  const openRun = runs.find((r) => `${r.session_id}/${r.plan_id}` === paneId);
  const byOrder = (a, b) => (a.order ?? Infinity) - (b.order ?? Infinity);
  const upNext = runs.filter((r) => stateOf(r) === 'queued' || stateOf(r) === 'planned').sort(byOrder).slice(0, 3);
  // REQ-648: the next best run is the first queued run in plan order (the plan ranks by business fit), else the best deferred one; its benefit is the plan's reason.
  const nextBest = upNext[0] || runs.filter((r) => stateOf(r) === 'deferred').sort(byOrder)[0]; // an archived run is never suggested
  return (
    <div className={`${FRAME} space-y-4`}>
      <UiPageHeader icon={ListChecks} title="Runs" subtitle="Up to 2 runs run at a time; the rest wait in order. Open any run to read it, then choose to run it or not." />
      {error && <PlainMessage role="alert" text={error} className="text-[12px] text-error-fg" />}
      {loaded && !runs.length && !error && <RunsEmpty onStart={onStart} />}
      <div className="flex items-start gap-5 max-md:flex-col max-md:items-stretch">
        <div className="min-w-0 flex-1 space-y-4">
          <section data-up-next="" className="space-y-2">
            <h2 className="text-sm font-semibold text-text-primary">Up next</h2>
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((i) => (upNext[i]
                ? <button data-variant="secondary" key={upNext[i].plan_id} type="button" data-up-next-run={upNext[i].plan_id} onClick={() => setOpenId(upNext[i].plan_id)} className="h-16 overflow-hidden rounded-lg border border-border px-3 py-2 text-start text-[12px] hover:border-primary">
                  <span className="block truncate font-semibold text-text-primary">{upNext[i].domain || upNext[i].plan_id}</span>
                  <span className="block text-text-secondary">{(upNext[i].core_tables || []).length} core tables</span>
                </button>
                : <div key={i} className="flex h-16 items-center rounded-lg border border-dashed border-border px-3 text-[12px] text-text-secondary">Nothing queued</div>))}
            </div>
            {nextBest && (
              <p data-next-best-run={nextBest.plan_id} className="text-[12px] text-text-secondary">
                <b className="text-text-primary">Next best run: {nextBest.domain || nextBest.plan_id}.</b>{nextBest.reason ? ` ${nextBest.reason}` : ''}
              </p>
            )}
          </section>
          <label className="flex items-center gap-2 text-[12px] text-text-secondary"><input type="checkbox" className="h-6 w-6 shrink-0" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />Show archived</label>
          <div role="tablist" aria-label="Runs" className="flex gap-2 border-b border-border">
            {TABS.map((t) => {
              const n = runs.filter((r) => (r.status === 'deferred') === (t.id === 'deferred') && stateOf(r) !== 'archived').length;
              return <button data-variant="secondary" key={t.id} type="button" role="tab" data-runs-tab={t.id} aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`px-3 py-1.5 text-sm font-semibold ${tab === t.id ? 'border-b-2 border-primary text-text-primary' : 'text-text-secondary'}`}>{t.label} ({n})</button>;
            })}
          </div>
      {SECTIONS.filter((section) => (section.tab || 'active') === tab).map((section) => {
        const rows = runs.filter(inSection(section, showArchived));
        if (!rows.length) return null;
        const title = section.labelled && rows[0].label && rows.every((r) => r.label === rows[0].label) ? rows[0].label : section.title;
        return (
          <section key={section.id} data-run-section={section.id} className="space-y-2">
            <h2 className="text-sm font-semibold text-text-primary">{title} ({rows.length})</h2>
            <ul className="space-y-2">
              {rows.map((run) => <RunRow key={`${run.session_id}/${run.plan_id}`} run={run} settings={settings} value={valueOf(run.session_id)} mvpsLive={portfolio?.sessions?.[String(run.session_id)]?.mvps_live} useCases={portfolio?.sessions?.[String(run.session_id)]?.use_cases} busy={busy === run.plan_id} onOpen={onOpen} onPick={(r, row) => { setOpenId(r.plan_id); if (row) { onOpenRun?.(r); if (!['queued', 'deferred', 'planned'].includes(r.status)) setPaneId(`${r.session_id}/${r.plan_id}`); } }} onStart={start} onCancel={cancel} onDefer={defer} onMove={move} onArchive={archive} onRestore={restore} onDelete={askDelete} />)}
            </ul>
          </section>
        );
      })}
      {anyRunValue(totals) && <ValueDisclaimer />}
      {deleting && <DeleteRunDialog run={deleting} assets={assets} busy={busy === deleting.plan_id} onConfirm={confirmDelete} onClose={() => setDeleting(null)} />}
        </div>
        <RunDetail run={runs.find((r) => r.plan_id === openId)} busy={busy === openId} onOpen={onOpen} onStart={start} onDefer={defer} onCancel={cancel} />
        {openRun && <RunPane run={openRun} settings={settings} value={valueOf(openRun.session_id)} userKey={settings?.userName || settings?.databricksHost || ''} onClose={() => setPaneId('')} onOpen={onOpen} onChanged={refresh} />}
      </div>
    </div>
  );
}

// REQ-587 D587-2 G7: what a session card says about a shared finding. A card merged into another links to it; a cross-domain card is marked.
// The link is the card's route (#/review/<session>/<card>), so it works with no handler; with onOpenCard the page opens the card in place instead.
export function SharedFindingNote({ card, cards = [], onOpenCard, sessionId = '' }) {
  const target = card?.merged_into ? cards.find((c) => String(c.id) === String(card.merged_into)) : null;
  if (!card?.merged_into && !card?.cross_domain) return null;
  const route = `#/review/${sessionId ? `${encodeURIComponent(sessionId)}/` : ''}${encodeURIComponent(card.merged_into || '')}`;
  return (
    <span data-shared-note="" className="inline-flex flex-wrap items-center gap-2 text-[12px] text-text-secondary">
      {card.merged_into && (
        <span>
          merged into{' '}
          <a href={route} onClick={onOpenCard ? (e) => { e.preventDefault(); onOpenCard(card.merged_into); } : undefined} className="font-semibold text-primary underline">
            {target?.name || card.merged_into}
          </a>
        </span>
      )}
      {card.cross_domain && <span className="rounded bg-info-bg px-1.5 py-0.5 font-medium text-info-fg">Cross-domain</span>}
    </span>
  );
}
