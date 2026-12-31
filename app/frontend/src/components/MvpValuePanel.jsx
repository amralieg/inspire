import { useEffect, useMemo, useState } from 'react';
import CalculateValueDialog from './CalculateValueDialog';
import { Loader2 } from 'lucide-react';
import ValueBox from './ValueBox';
import ValueBigNumber from './ValueBigNumber.jsx';
import ValueDisclaimer from './ValueDisclaimer';
import MeasureSettings from './valueWizard/MeasureSettings.jsx';
import { tableOfUseCase, useCalculatedValues } from '../lib/calculatedValue';
import { trackingIdOf } from '../lib/useCaseFields';
import { useValueRead } from '../lib/useValueLedger';
import { valueQuery } from '../lib/valueLedger';
import { shownYearly } from '../lib/valueWizard';
import { makeApiPutJson } from '../lib/apiClient';

// REQ-440: the use case value inside the Build MVP Measure step. One saved value per use case, shared with the card and the run totals:
// the same value box, the same Calculate value dialog, the same reads (answers and totals). No formula here; the numbers are the server's.
const btn = 'rounded-md border border-border px-3 py-1.5 text-sm text-text-secondary hover:bg-bg-subtle';

export default function MvpValuePanel({ uc, sessionId, settings, apiFetch, apiPostJson, measure }) {
  const id = trackingIdOf(uc);
  const { inspireDatabase, warehouseId } = settings;
  const apiPutJson = useMemo(() => makeApiPutJson({ token: settings.token, databricksHost: settings.databricksHost }), [settings.token, settings.databricksHost]);
  const [tick, setTick] = useState(0);
  const [calc, setCalc] = useState(false);
  useEffect(() => { if (measure?.open) setCalc(true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const calculated = useCalculatedValues({ apiFetch, apiPostJson, apiPutJson, inspireDatabase, warehouseId, sessionId });
  const values = useMemo(() => ({
    ...calculated,
    run: async (...a) => { const got = await calculated.run(...a); setTick((n) => n + 1); return got; },
    undo: async (...a) => { const got = await calculated.undo(...a); setTick((n) => n + 1); return got; },
  }), [calculated]);
  const totals = useValueRead(apiFetch, `/api/inspire/value/totals?${valueQuery(inspireDatabase, warehouseId, { session_id: String(sessionId) })}`, tick);
  const summary = totals?.use_cases?.[id] || null;
  if (!totals) return null;
  const savedRaw = calculated.byId[id] || null;
  const saved = savedRaw && { ...savedRaw, yearly: shownYearly(summary?.status === 'estimated' && savedRaw.yearly ? { ...savedRaw.yearly, calculated: false } : savedRaw.yearly, savedRaw.answers?.plan?.review) };
  const answered = calculated.savedOf(id); // REQ-UPG-01 (D-C73-2): saved answers without a yearly still seed the dialog and earn Edit
  const status = (summary?.status !== 'none' && summary?.status) || (saved ? (saved.yearly?.calculated ? 'calculated' : 'estimated') : 'none'); // REQ-UPG-01: totals say none for upgraded saved answers; the box shows the saved value, so the status follows it
  // FX-52 (D51): Inspire's own estimate, an out-of-date one or none at all is not a value the person calculated: ask them to.
  const loading = !saved && !calculated.loaded && !summary;
  const none = !loading && !saved && !(answered && status === 'estimated') && ['none', 'estimated', 'not_estimated'].includes(status);
  const editable = !none && (status === 'calculated' || status === 'estimated');
  return (
    <>
    {!loading && !none && <ValueDisclaimer />}
    <section data-mvp-value="" aria-label="Value of this use case" className="max-w-full rounded-xl border border-border bg-surface px-4 pb-5 pt-3">
      <h3 className="text-sm font-semibold text-text-primary">Value of this use case</h3>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        {loading && <p data-value-loading="" className="text-[12px] text-text-secondary">Loading value... <Loader2 size={14} aria-hidden className="inline motion-safe:animate-spin" /></p>}
        {!loading && !none && <ValueBox yearly={shownYearly(saved?.yearly || null, saved?.answers?.plan?.review || null)} summary={summary} status={status} canCalculate onCalculate={() => setCalc(true)} />}
        {none && <ValueBox canCalculate onCalculate={() => setCalc(true)} status="none" />}
        {none && <p data-value-none="" className="min-w-0 flex-1 text-[12px] text-text-secondary">No value yet</p>}
        {editable && <button data-variant="secondary" type="button" className={btn} onClick={() => setCalc(true)}>Edit</button>}
        {status === 'measured' && <p className="min-w-0 flex-1 text-[12px] text-text-secondary">This amount is measured by the MVP, so it cannot be edited here.</p>}
      </div>
      {!loading && !none && status !== 'measured' && <ValueBigNumber yearly={shownYearly(saved?.yearly || null, saved?.answers?.plan?.review || null)} answers={saved?.answers || answered?.answers} onOpen={() => setCalc(true)} />}
      {status === 'measured' && measure && <div className="mt-3"><MeasureSettings measure={measure} /></div>}
      {calc && (
        <CalculateValueDialog uc={uc} table={tableOfUseCase(uc)} apiPostJson={apiPostJson} apiFetch={apiFetch} inspireDatabase={inspireDatabase} warehouseId={warehouseId}
          sessionId={sessionId} saved={answered?.answers || null} version={answered?.version || null} values={values} measure={measure} onClose={() => setCalc(false)} />
      )}
    </section>
    </>
  );
}
