// REQ-507 L4: the Data step. Page scope:facts shows the records found and the date column; scope:choice offers All data, Last 12 months or
// My own filter. No money here.
import { PlainMessage } from '../TechnicalDetails';
import { useState } from 'react';
import { CalendarDays, CalendarRange, Globe, ListFilter } from 'lucide-react';
import OptionCards from '../OptionCards.jsx';
import { plainCamel } from '../../lib/docgen/docText.js';
import { RECOMMENDED } from '../../lib/recommended';
import { SCOPE_ROUTE, choiceDates, factsLine, scopeChoices, scopeOfChoice } from '../../lib/valueScope.js';

const SCOPE_ICON = { all: Globe, last_12: CalendarRange, filter: ListFilter };
const card = 'rounded-lg border px-4 py-4 text-start text-sm';

export function DatePick({ facts, onChange }) {
  return (
    <div data-date-pick="" className="space-y-1">
      <p data-date-question="" className="text-sm font-semibold text-text-primary">Which date shows when each record happened?</p>
      <p className="text-sm text-text-secondary">For example: the day an order was placed, not the day it was edited. Pick one.</p>
      <OptionCards label="Which date shows when each record happened?" value={facts.date_column || ''} onChange={onChange}
        options={facts.date_candidates.map((c) => ({ id: c.column, label: plainCamel(c.column), detail: choiceDates({ start: c.first, end: c.last }), icon: CalendarDays }))} />
    </div>
  );
}

export default function StepScope({ page, facts, scope, onScope, onFacts, post, useCase }) {
  const [error, setError] = useState('');
  const [changing, setChanging] = useState(false);
  if (!facts) return null;
  if (page === 'scope:facts') {
    const pick = async (date_column) => {
      setError('');
      try {
        const reply = await post(SCOPE_ROUTE, { date_column });
        if (reply?.facts) onFacts(reply.facts);
      } catch (e) { setError(e?.message || 'Could not read that date column.'); }
    };
    return (
      <div data-wizard-page="scope:facts" className="space-y-3">
        <div data-scope-facts="" dir="auto" className="rounded-md border border-border bg-bg-subtle px-3 py-2 text-sm">
          <p>{factsLine(facts, useCase?.noun || 'record')}</p>
          {facts.date_column && <p>Date used to place each record in time: <b>{plainCamel(facts.date_column)}</b>{facts.date_candidates?.length > 1 && <button data-variant="secondary" type="button" onClick={() => setChanging((c) => !c)} className="ms-2 text-db-red-fg underline">{changing ? 'Keep it' : 'Change'}</button>}</p>}
        </div>
        {changing && facts.date_candidates?.length > 1 && <DatePick facts={facts} onChange={pick} />}
        {error && <PlainMessage text={error} role="alert" className="text-sm text-error-fg" />}
      </div>
    );
  }
  const choices = scopeChoices(facts);
  const chosen = scope?.choice || null;
  return (
    <div data-wizard-page="scope:choice">
      <div className="grid items-start gap-2 sm:grid-cols-3" data-choice="scope">
        {choices.map((c) => (
          <button key={c.id} type="button" data-scope-choice={c.id} data-option={c.recommended ? 'true' : c.id} data-recommended={c.recommended ? 'true' : undefined} aria-pressed={chosen === c.id}
            onClick={() => onScope({ ...(scopeOfChoice(c.id, facts) || { phrase: c.label, filters: [], window: null }), choice: c.id })}
            className={`${card} ${chosen === c.id ? 'border-primary-solid bg-bg-subtle' : 'border-border bg-surface'}`}>
            {c.recommended && <span className="mb-1 inline-block rounded-full bg-success-bg border border-success/30 px-1.5 py-px text-sm font-semibold text-success-fg whitespace-nowrap">{RECOMMENDED}</span>}
            {(() => { const Icon = SCOPE_ICON[c.id]; return <Icon size={20} aria-hidden className="mb-1 text-db-red-fg" />; })()}
            <span className="block font-semibold">{c.label}</span>
            <span className="block text-sm text-text-secondary">
              {c.id === 'all' && 'All records'}
              {c.id === 'last_12' && choiceDates(c)}
              {c.id === 'filter' && 'Describe the rows to keep in plain English.'}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
