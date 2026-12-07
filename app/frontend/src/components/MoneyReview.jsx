import { AlertTriangle } from 'lucide-react';
import {
  NOT_RELIABLE, NOTHING_TO_ACT, amountText, assumptionLabel, capacityText, columnWords, historyLines, lastRunText, notReliableReason, nothingToActText,
  previewSampleText, tiersText,
} from '../lib/moneyReview';
import { liveImpact, stakeCurrency, stakeLabel, stakeWords } from '../lib/targetKpi';
import { RunScopeLine } from './RunScope';
import DataGrid from './DataGrid';
import { VIBE_FEATURES_LABEL } from '../lib/implementWizard';
import { PlainMessage } from './TechnicalDetails';
import BusyNote from './BusyNote';

const setByText = (a) => (a.changed_by ? `${a.changed_by} in the App` : 'Genie, in the notebook');

const assumptionColumns = (currency) => [
  { key: 'name', label: 'Assumption', value: (a) => assumptionLabel(a.name), className: 'py-1 pe-3 text-text-primary' },
  { key: 'value', label: 'Value', kind: 'number', value: (a) => a.value, render: (a) => amountText(a.value, a.kind, currency), className: 'py-1 pe-3 font-mono text-text-primary' },
  { key: 'set_by', label: 'Set by', value: setByText, className: 'py-1 text-text-secondary' },
];

const VIBE_TO_COUNT = `To change how it is counted, add a vibe in ${VIBE_FEATURES_LABEL} and Rebuild builds it.`;

export function NothingToActCard({ run }) {
  const text = nothingToActText(run);
  if (!text) return null;
  return (
    <section aria-label={notReliableReason(run) ? NOT_RELIABLE : NOTHING_TO_ACT} role="status"
      className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning-bg px-3.5 py-3 text-[13px] text-warning-fg">
      <AlertTriangle size={16} className="mt-px shrink-0" aria-hidden />
      <p>{text}</p>
    </section>
  );
}

export default function MoneyReview({ money, error = '', impact = null, scope = null }) {
  const stake = liveImpact(money?.run, impact);
  const words = stakeWords(stake);
  if (error) return <PlainMessage text={`go/inspire could not read the ${words} of the last run: ${error}`} role="alert" className="text-[12px] text-error-fg" />;
  if (!money) return <BusyNote className="text-[12px] text-text-secondary" text={`Reading how the last run counted the ${words}`} />;
  if (money.withheld) return <p data-money-withheld="" className="text-[12px] text-text-secondary">{money.withheld}</p>;
  const { model, run } = money;
  const sample = previewSampleText(run);
  const capacity = capacityText(run);
  if (!model) {
    return (
      <>
        <p data-money-pending="" className="text-[12px] text-text-secondary">
          Genie proposes how the {words} on each row is counted, and its assumptions, when the notebook first runs. Say below how it should be counted, and go/inspire checks it after the build.
        </p>
        {sample && <p data-preview-sample="" className="text-[12px] text-text-secondary">{sample}</p>}
        {capacity && <p data-capacity="" className="text-[12px] text-text-secondary">{capacity}</p>}
      </>
    );
  }
  const currency = stakeCurrency(stake);
  const values = Object.fromEntries(model.assumptions.map((a) => [a.name, a.value]));
  const tiers = tiersText(run, stake);
  const lines = historyLines(money.history, currency);
  const outcome = lastRunText(run, stake);
  return (
    <section aria-label={`${stakeLabel(stake)} review`} className="space-y-2.5 rounded-lg border border-border bg-bg-subtle/50 p-3 text-[12px]">
      <h5 className="text-[13px] font-semibold text-text-primary">How Genie counts the {words}</h5>
      <RunScopeLine facts={scope} />
      {model.parts.length > 0 && (
        <p data-formula="" className="text-[13px] text-text-primary">
          Each row: {model.parts.map((p, i) => (p.text != null ? <span key={i}>{p.text}</span>
            : p.column ? <i key={i}>{columnWords(p.column)}</i> : <b key={i}>{amountText(values[p.assumption], p.kind, currency)}</b>))} = its {words}.
        </p>
      )}
      {model.assumptions.length > 0 && (
        <DataGrid label="Assumptions" grid="money:assumptions" columns={assumptionColumns(currency)} rows={model.assumptions} rowKey={(a) => a.name}
          rowProps={(a) => ({ 'data-assumption': a.name })} rowClassName={() => 'border-t border-border'} tableClassName="w-full text-start"
          headRowClassName="text-text-secondary" headClassName="py-1 pe-3 font-semibold" />
      )}
      {model.changed && <p className="text-text-primary">Owners changed an assumption in the App after the last run, so the next run uses the values above.</p>}
      {tiers && <p data-tiers="" className="text-text-secondary">{tiers}</p>}
      {sample && <p data-preview-sample="" className="text-text-secondary">{sample}</p>}
      {outcome && <p data-last-run="" className="text-text-secondary">{outcome}</p>}
      {capacity && <p data-capacity="" className="text-text-secondary">{capacity}</p>}
      {lines.length > 0 && <ul aria-label="Assumption changes" className="list-disc ps-5 text-text-secondary">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
      <p data-change-how="" className="text-text-secondary">
        {model.assumptions.length > 0
          ? `${VIBE_TO_COUNT} Owners of the App can change the assumption values there.`
          : `This formula uses only each row\u2019s own numbers, so the App has no assumption to change. ${VIBE_TO_COUNT}`}
      </p>
    </section>
  );
}
