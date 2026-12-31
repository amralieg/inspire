import { useMemo, useRef, useState } from 'react';
import { MONEY_CURRENCY_CHOICES } from '../lib/moneyDefaults.js';

// REQ-781/783: the one currency picker, a searchable combobox of "EUR € Euro" options; the choice is a label for the amounts, never a conversion.
const NAMES = new Intl.DisplayNames(['en'], { type: 'currency' });
const nameOf = (code) => { try { return NAMES.of(code) || code; } catch { return code; } };
const symbolOf = (code) => { try { return new Intl.NumberFormat('en', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((p) => p.type === 'currency')?.value || code; } catch { return code; } };
let OPTIONS;
const options = () => OPTIONS || (OPTIONS = MONEY_CURRENCY_CHOICES.map((code) => {
  const name = nameOf(code); const symbol = symbolOf(code);
  return { code, name, symbol, label: [code, symbol !== code && symbol, name !== code && name].filter(Boolean).join(' ') };
}));
export const labelOf = (code) => options().find((o) => o.code === code)?.label || code;

// Code first, then name by its start or a word start, then any other match; the list order breaks ties.
export function searchCurrencies(query) {
  const q = query.trim().toLowerCase();
  if (!q) return options();
  const rank = (o) => {
    const code = o.code.toLowerCase(); const name = o.name.toLowerCase();
    if (code === q) return 0;
    if (code.startsWith(q) || o.symbol.toLowerCase() === q) return 1;
    if (name.startsWith(q) || name.includes(` ${q}`)) return 2;
    return code.includes(q) || name.includes(q) || o.symbol.toLowerCase().includes(q) ? 3 : 4;
  };
  return options().map((o, i) => ({ o, r: rank(o), i })).filter((x) => x.r < 4).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.o);
}

export default function CurrencySelect({ id, value, onChange, disabled = false, className = 'rounded-md border border-border bg-surface px-2 py-1 text-sm disabled:opacity-60' }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const list = useRef(null);
  const found = useMemo(() => searchCurrencies(query), [query]);
  const listId = `${id || 'currency'}-listbox`;
  const close = () => { setOpen(false); setQuery(''); };
  const pick = (code) => { close(); if (code !== undefined && code !== value) onChange(code); };
  const move = (to) => {
    const next = Math.max(0, Math.min(found.length - 1, to));
    setActive(next);
    list.current?.children[next]?.scrollIntoView?.({ block: 'nearest' });
  };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) { setOpen(true); setActive(Math.max(0, found.findIndex((o) => o.code === value))); } else move(active + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Enter' && open) {
      e.preventDefault(); e.stopPropagation();
      if (found[active]) pick(found[active].code); else close();
    } else if (e.key === 'Escape' && open) {
      e.preventDefault(); e.stopPropagation(); close();
    }
  };
  return (
    <span data-currency-select="" className="relative inline-block">
      <input id={id} data-option-count={options().length} dir="auto" type="text" role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={open && found[active] ? `${listId}-${found[active].code}` : undefined}
        autoComplete="off" spellCheck={false} disabled={disabled} className={className}
        value={open ? query : labelOf(value)}
        onFocus={(e) => { setOpen(true); setQuery(''); setActive(Math.max(0, options().findIndex((o) => o.code === value))); e.target.select?.(); }}
        onChange={(e) => { setOpen(true); setQuery(e.target.value); setActive(0); }}
        onKeyDown={onKeyDown} onBlur={close} />
      {open && (
        <ul id={listId} ref={list} role="listbox" tabIndex={-1} className="absolute start-0 z-overlay mt-1 max-h-60 min-w-full w-max overflow-auto rounded-md border border-border bg-surface py-1 text-sm font-normal text-text-primary shadow-lg">
          {found.length === 0 && <li className="px-2 py-1 text-text-tertiary">No currency matches</li>}
          {found.map((o, i) => (
            <li key={o.code} id={`${listId}-${o.code}`} role="option" aria-selected={o.code === value} data-active={i === active || undefined}
              onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => pick(o.code)}
              className={`cursor-pointer whitespace-nowrap px-2 py-1 ${i === active ? 'bg-bg-subtle' : ''} ${o.code === value ? 'font-semibold' : ''}`}>{o.label}</li>
          ))}
        </ul>
      )}
    </span>
  );
}
