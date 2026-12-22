import ValueBox from './ValueBox';

// REQ-432, REQ-438: the value box under or beside the Inspire score on a card (all states), and its read-only form for the details drawer.
export default function CardValueLine({ yearly = null, summary = null, canCalculate = false, onCalculate, onEdit, onManual, onHistory, calculating = false, queued = false }) {
  return <ValueBox yearly={yearly} summary={summary} canCalculate={canCalculate} onCalculate={onCalculate} onEdit={onEdit} onManual={onManual} onHistory={onHistory} calculating={calculating} queued={queued} />;
}

export function YearlyValueLine({ yearly, summary = null }) {
  return <div className="mt-2 pt-1"><div className="flex flex-wrap items-start gap-3"><ValueBox yearly={yearly} summary={summary} readOnly /></div></div>;
}
