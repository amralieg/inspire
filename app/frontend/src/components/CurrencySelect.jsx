import { MONEY_CURRENCY_CHOICES } from '../lib/moneyDefaults.js';

// REQ-781: the one currency picker (the codes of moneyDefaults); the choice is a label for the amounts, never a conversion.
export default function CurrencySelect({ id, value, onChange, disabled = false, className = 'rounded-md border border-border bg-surface px-2 py-1 text-sm disabled:opacity-60' }) {
  return (
    <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={className}>
      {MONEY_CURRENCY_CHOICES.map((c) => <option key={c} value={c}>{c}</option>)}
    </select>
  );
}
