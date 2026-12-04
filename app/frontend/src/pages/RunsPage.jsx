import { useCallback, useEffect, useMemo, useState } from 'react';
import { ListChecks } from 'lucide-react';
import { cancelRun, listRuns, promptCacheText, startRun } from '../lib/runPlanClient';
import Button from '../components/ui/Button';
import UiPageHeader from '../components/ui/PageHeader';
import { PlainMessage } from '../components/TechnicalDetails';
import { FRAME } from '../lib/layout';
import { makeApiFetch } from '../lib/apiClient';
import { useValueRead } from '../lib/useValueLedger';
import { valueQuery } from '../lib/valueLedger';
import { anyRunValue } from '../lib/valueFooter';
import { runAmount } from '../components/RunMetrics';
import { moneyText } from '../components/ValueBox';
import ValueDisclaimer from '../components/ValueDisclaimer';
import { metricStyle } from '../lib/metricStyle';

// REQ-587 G5/G6: the runs of a session. The queue (at most 2 running, a failed or cancelled run frees its slot) lives in the backend; this page shows states.
const POLL_MS = 5000;
const STATE_LABEL = { running: 'Running', queued: 'Queued', deferred: 'Deferred', done: 'Done', failed: 'Failed', cancelled: 'Cancelled', planned: 'Planned' };
const SECTIONS = [
  { id: 'running', title: 'Running', states: ['running'] },
  { id: 'queued', title: 'Queued', states: ['queued', 'planned'] },
  { id: 'deferred', title: 'Deferred', states: ['deferred'] },
  { id: 'finished', title: 'Finished', states: ['done', 'failed', 'cancelled'] },
];
const STATE_TONE = { failed: 'text-error-fg', cancelled: 'text-text-secondary', done: 'text-success-fg' };

function progressOf(run) {
  const p = run.progress || {};
  const total = Number(p.total) || 0;
  const done = Number(p.done) || 0;
  const pct = Number.isFinite(Number(p.percent)) ? Number(p.percent) : total ? Math.round((done / total) * 100) : 0;
  return { done, total, pct: Math.max(0, Math.min(100, pct)) };
}

function RunRow({ run, value, busy, onOpen, onStart, onCancel }) {
  const { done, total, pct } = progressOf(run);
  const missing = Array.isArray(run.missing_tables) ? run.missing_tables : [];
  const state = run.status;
  const live = state === 'running' || state === 'queued' || state === 'deferred' || state === 'planned';
  return (
    <li data-run-row={run.plan_id} className="grid grid-cols-[minmax(0,1fr)_10rem_repeat(3,6rem)] items-center gap-3 rounded-lg border border-border px-3 py-2 text-[12px]">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-text-primary">{run.domain || run.plan_id}{run.business_name ? <span data-run-business="" className="font-normal text-text-secondary"> · {run.business_name}</span> : null}</span>
        <span className={`block ${STATE_TONE[state] || 'text-text-secondary'}`}>{STATE_LABEL[state] || state}</span>
        {state === 'failed' && run.reason && <span data-run-reason="" className="block text-text-secondary">{run.reason}</span>}
        {run.cache && <span data-prompt-cache="" className="block text-text-secondary">{promptCacheText(run.cache)}</span>}
        {missing.length > 0 && (
          <span data-run-missing="" className="block text-warning-fg">
            Missing tables: {missing.map((t) => <code key={t} className="me-1">{t}</code>)}
          </span>
        )}
      </span>
      <span className="flex flex-col gap-1">
        <span
          role="progressbar" aria-label={`Progress of ${run.domain || run.plan_id}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
          className="h-1.5 w-full overflow-hidden rounded-full bg-bg-subtle"
        >
          <span className="block h-full bg-primary-solid" style={{ width: `${pct}%` }} />
        </span>
        <span className="text-text-secondary">{total ? `${done} of ${total}` : state === 'done' ? 'Finished' : 'No progress yet'}</span>
        {state === 'done' && runAmount(value) && <span data-run-value-box="" data-metric="value" className={`rounded-md px-2 py-0.5 font-semibold ${metricStyle('value').box}`}>{moneyText(runAmount(value).currency, runAmount(value).amount)} a year</span>}
      </span>
      {/* REQ-608 runs#23/#24: three fixed action slots, Open then Cancel then the one filled action on the right. */}
      <Button variant="secondary" size="sm" className="col-start-3 w-full" onClick={() => onOpen?.(run)}>Open</Button>
      {live && <Button variant="danger" size="sm" className="col-start-4 w-full" disabled={busy} onClick={() => onCancel(run)}>Cancel</Button>}
      {(state === 'deferred' || state === 'failed') && (
        <Button size="sm" className="col-start-5 w-full" disabled={busy || missing.length > 0} onClick={() => onStart(run)}>{state === 'failed' ? 'Run again' : 'Start'}</Button>
      )}
    </li>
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

export default function RunsPage({ settings, sessionId = '', onOpen, onStart }) {
  const [runs, setRuns] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [loaded, setLoaded] = useState(false);
  const ctx = useMemo(() => ({
    token: settings?.token, databricksHost: settings?.databricksHost, inspireDatabase: settings?.inspireDatabase, warehouseId: settings?.warehouseId,
  }), [settings?.token, settings?.databricksHost, settings?.inspireDatabase, settings?.warehouseId]);

  const apiFetch = useMemo(() => makeApiFetch({ token: settings?.token, databricksHost: settings?.databricksHost }), [settings?.token, settings?.databricksHost]);
  const totals = useValueRead(apiFetch, ctx.inspireDatabase && ctx.warehouseId ? `/api/inspire/value/totals?${valueQuery(ctx.inspireDatabase, ctx.warehouseId)}` : '');
  const valueOf = (sid) => (totals?.runs || []).find((r) => String(r.session_id) === String(sid))?.run_value || null;
  const refresh = useCallback(async () => {
    try { setRuns(await listRuns(sessionId, ctx)); setError(''); } catch (e) { setError(e?.message || 'The runs could not be read.'); }
    setLoaded(true);
  }, [sessionId, ctx]);
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, POLL_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  const act = (call) => async (run) => {
    setBusy(run.plan_id);
    try {
      const answer = await call(run.plan_id, ctx);
      // The answer carries the new state: a Start while 2 run says Queued.
      if (answer?.status) setRuns((list) => list.map((r) => (r.plan_id === run.plan_id ? { ...r, status: answer.status } : r)));
      await refresh();
    } catch (e) { setError(e?.message || 'That did not work.'); }
    setBusy('');
  };
  const start = act(startRun);
  const cancel = act(cancelRun);
  // REQ-648: the highest-ranked run not started yet (plan order), with the plan's own reason when it has one.
  const next = runs.filter((r) => r.status === 'deferred' || r.status === 'planned').sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity))[0];
  const nextTables = Array.isArray(next?.core_tables) ? next.core_tables.length : 0;

  return (
    <div className={`${FRAME} space-y-4`}>
      <UiPageHeader icon={ListChecks} title="Runs" subtitle="At most two runs at a time; the rest wait their turn." />
      {error && <PlainMessage role="alert" text={error} className="text-[12px] text-error-fg" />}
      {loaded && !runs.length && !error && <RunsEmpty onStart={onStart} />}
      {next && (
        <section data-next-best-run={next.plan_id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-bg-subtle px-3 py-2 text-[12px]">
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-text-primary">Next best run: {next.domain || next.plan_id}</span>
            <span className="block text-text-secondary">Most aligned to your business goal{next.order != null ? ` (rank ${next.order})` : ''}, {nextTables} {nextTables === 1 ? 'table' : 'tables'}.{next.reason ? ` Benefit: ${next.reason}` : ''}</span>
          </span>
          <Button size="sm" disabled={busy === next.plan_id || (next.missing_tables || []).length > 0} onClick={() => start(next)}>Start</Button>
        </section>
      )}
      {SECTIONS.map((section) => {
        const rows = runs.filter((r) => section.states.includes(r.status));
        if (!rows.length) return null;
        return (
          <section key={section.id} data-run-section={section.id} className="space-y-2">
            <h2 className="text-sm font-semibold text-text-primary">{section.title} ({rows.length})</h2>
            <ul className="space-y-2">
              {rows.map((run) => <RunRow key={run.plan_id} run={run} value={valueOf(run.session_id)} busy={busy === run.plan_id} onOpen={onOpen} onStart={start} onCancel={cancel} />)}
            </ul>
          </section>
        );
      })}
      {anyRunValue(totals) && <ValueDisclaimer />}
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
