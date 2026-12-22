import { Fragment, useEffect, useMemo, useState } from 'react';
import SidePane from './SidePane';
import ModalDialog from './ModalDialog';
import PriorityHeatmap from './PriorityHeatmap';
import { PlainMessage } from './TechnicalDetails';
import { RunValueLine } from './ValueTotalsPanel';
import Button from './ui/Button';
import BusyNote from './BusyNote';
import { metricStyle } from '../lib/metricStyle.js';
import { makeApiFetch } from '../lib/apiClient';
import { archiveRun, cancelPlan, deleteRun, restoreRun, runAssets, runSavedCost } from '../lib/runPlanClient';

// RUN-3: what a click on a run opens. Which actions a state allows (the others stay visible and disabled).
const FINISHED = ['done', 'failed', 'cancelled'];
export const runActions = (run) => {
  const archived = Boolean(run?.archived) || run?.status === 'archived' || run?.label === 'Archived';
  const state = run?.status;
  return {
    open: !archived && (state === 'done' || state === 'failed' || state === 'running'),
    cancel: !archived && (state === 'running' || state === 'queued' || state === 'planned'),
    archive: !archived && FINISHED.includes(state),
    restore: archived,
    delete: archived || FINISHED.includes(state),
  };
};

const usd = (n) => (n !== null && n !== undefined && Number.isFinite(Number(n)) ? `$${Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}` : '-');
const inputRows = (inputs) => (Array.isArray(inputs) ? inputs.map((i) => [i.name ?? i.label ?? '', i.value]) : Object.entries(inputs || {}));
const ASSET_KINDS = [['apps', 'Apps'], ['dashboards', 'Dashboards'], ['genie', 'Genie spaces']];
const nameOf = (a) => (typeof a === 'string' ? a : a?.name || a?.title || a?.id || '');

function SavedCost({ cost }) {
  if (!cost) return <p className="text-[12px] text-text-secondary">Saved discovery cost is not available yet.</p>;
  return (
    <div data-run-saved-cost="" data-metric="saved" className={`space-y-1 rounded-lg border px-3 py-1.5 text-[12px] ${metricStyle('saved').box}`}>
      {usd(cost.saved) === '-'
        ? <div data-saved-unknown="" className="text-[12px] text-text-secondary">Actual cost not recorded for this run, so the saving is unknown. Manual estimate: <span className="font-semibold tabular-nums text-text-primary">{usd(cost.manual_estimate)}</span></div>
        : <div className="text-[18px] font-extrabold tabular-nums text-success-fg">{usd(cost.saved)} <span className="text-[12px] font-normal text-text-secondary">saved</span></div>}
      <p data-saved-formula="" className="text-text-secondary">{cost.formula}</p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5">
        <dt>Manual estimate</dt><dd className="tabular-nums" data-saved-input="manual_estimate">{usd(cost.manual_estimate)}</dd>
        <dt>Actual cost of this run</dt><dd className="tabular-nums" data-saved-input="actual_cost">{usd(cost.actual_cost) === '-' ? 'actual cost not recorded for this run' : usd(cost.actual_cost)}</dd>
        {inputRows(cost.inputs).map(([k, v]) => (<Fragment key={k}><dt>{k}</dt><dd className="tabular-nums" data-saved-input={k}>{v === null || v === undefined ? '-' : String(v)}</dd></Fragment>))}
      </dl>
    </div>
  );
}

function DeleteDialog({ assets, busy, error, onConfirm, onClose }) {
  const listed = ASSET_KINDS.map(([k, title]) => [title, (assets?.[k] || []).map(nameOf)]).filter(([, l]) => l.length);
  return (
    <ModalDialog titleId="run-delete-title" title="Delete this run?" onClose={onClose} dialogAttrs={{ 'data-run-delete': '' }}
      footer={<><Button variant="secondary" size="sm" onClick={onClose}>Keep it</Button><Button variant="danger" size="sm" disabled={busy || !assets} onClick={onConfirm}>Delete run</Button></>}>
      <p className="text-[12px] text-text-secondary">The run and its records are deleted. The assets it made are NOT removed:</p>
      {!assets && !error && <BusyNote inline className="text-[12px] text-text-secondary" text="Reading its assets..." />}
      {listed.map(([title, names]) => (
        <div key={title} data-run-assets={title}><div className="text-caption font-semibold text-text-secondary">{title} ({names.length})</div><ul className="ps-4 text-[12px]">{names.map((n) => <li key={n} className="break-all">{n}</li>)}</ul></div>
      ))}
      {assets && !listed.length && <p className="text-[12px] text-text-secondary">It made no apps, dashboards or Genie spaces.</p>}
      {error && <PlainMessage text={error} role="alert" className="text-[12px] text-error-fg" />}
    </ModalDialog>
  );
}

export default function RunPane({ run, settings, value, userKey = '', onClose, onOpen, onChanged }) {
  const ctx = useMemo(() => ({ token: settings?.token, databricksHost: settings?.databricksHost, inspireDatabase: settings?.inspireDatabase, warehouseId: settings?.warehouseId, sessionId: run.session_id }),
    [settings?.token, settings?.databricksHost, settings?.inspireDatabase, settings?.warehouseId, run.session_id]);
  const [cost, setCost] = useState(null);
  const [results, setResults] = useState(null);
  const [assets, setAssets] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const planId = run.plan_id;
  const can = runActions(run);
  useEffect(() => {
    let live = true;
    runSavedCost(planId, ctx).then((c) => live && setCost(c), () => {});
    if (run.session_id != null) {
      const q = new URLSearchParams({ inspire_database: ctx.inspireDatabase || '', warehouse_id: ctx.warehouseId || '', session_id: String(run.session_id) });
      makeApiFetch({ token: ctx.token, databricksHost: ctx.databricksHost })(`/api/inspire/results?${q}`).then((d) => live && setResults(d?.results || null), () => {});
    }
    return () => { live = false; };
  }, [planId, run.session_id, ctx]);
  const domains = useMemo(() => results?.domains || [], [results]);
  const useCases = useMemo(() => domains.flatMap((d) => (d.use_cases || []).map((u) => ({ ...u, _domain: d.domain_name }))), [domains]);
  const act = (call, after) => async () => {
    setBusy(true); setError('');
    try { await call(planId, ctx); await onChanged?.(); after?.(); } catch (e) { setError(e?.message || 'That did not work.'); }
    setBusy(false);
  };
  const askDelete = () => { setConfirm(true); setAssets(null); setError(''); runAssets(planId, ctx).then(setAssets, (e) => setError(e?.message || 'Its assets could not be read.')); };
  return (
    <>
      <SidePane label={run.domain || planId} userKey={userKey} onClose={onClose} data-run-pane={planId}
        actions={<>
          <Button size="sm" variant="secondary" disabled={!can.open || busy} onClick={() => onOpen?.(run)}>Open</Button>
          <Button size="sm" variant="secondary" disabled={!can.archive || busy} onClick={act(archiveRun, onClose)}>Archive</Button>
          <Button size="sm" variant="secondary" disabled={!can.restore || busy} onClick={act(restoreRun)}>Restore</Button>
          <Button size="sm" variant="danger" disabled={!can.cancel || busy} onClick={act(cancelPlan)}>Cancel</Button>
          <Button size="sm" variant="danger" disabled={!can.delete || busy} onClick={askDelete}>Delete</Button>
        </>}>
        {error && !confirm && <PlainMessage text={error} role="alert" data-run-pane-error="" className="text-[12px] text-error-fg" />}
        <section aria-label="Summary" data-run-summary=""><h3 className="text-sm font-semibold text-text-primary">Summary</h3>
          <p className="text-[12px] text-text-secondary">{results?.executive_summary || run.reason || 'No summary yet.'}</p></section>
        <section aria-label="Use case priority" data-run-priority=""><h3 className="mb-1 text-sm font-semibold text-text-primary">Use case priority</h3>
          {useCases.length ? <PriorityHeatmap useCases={useCases} domains={domains} /> : <p className="text-[12px] text-text-secondary">No use cases yet.</p>}</section>
        <section aria-label="Value" data-run-value-section=""><h3 className="mb-1 text-sm font-semibold text-text-primary">Value</h3>
          <RunValueLine value={value} useCaseCount={useCases.length || undefined} /></section>
        <section aria-label="Saved discovery cost"><h3 className="mb-1 text-sm font-semibold text-text-primary">Saved discovery cost</h3><SavedCost cost={cost} /></section>
      </SidePane>
      {confirm && <DeleteDialog assets={assets} busy={busy} error={error} onClose={() => setConfirm(false)}
        onConfirm={act(deleteRun, () => { setConfirm(false); onClose(); })} />}
    </>
  );
}
