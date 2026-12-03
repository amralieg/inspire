// REQ-587 W6: domains and subdomains. POST /api/inspire/domains/propose groups the tables; the person renames, adds manual domains, moves tables
// and merges small domains. Every name goes through the shared validator (app/shared/domainRules.mjs); there is no other one.
// Props (lib/startWizard.js): draft, setDraft, settings, apiFetch, onReady. Reads draft.tables ([{ name, comment? }] or names) or the tables of
// draft.plan.runs; writes draft.domains = [{ name, userNamed, tables: [name], subdomains: [{ name, tables: [name] }], closest? }].
import { useCallback, useEffect, useRef, useState } from 'react';
import { makeApiPostJson } from '../../lib/apiClient';
import { DOMAIN_RULES, MERGE_BELOW_TABLES, domainCountProblem, problemText, validateName } from '../../../../shared/domainRules.mjs';
import { PlainMessage } from '../TechnicalDetails';
import BusyNote from '../BusyNote';
import DomainIcon from '../DomainIcon';
import { Combine, Pencil, Scissors, Trash2 } from 'lucide-react';

export const DOMAINS_ROUTE = '/api/inspire/domains/propose';
const chunkSize = (n) => Math.min(100, Math.max(8, Math.ceil(n / 6))); // tables per request: about 6 answers show progress; a model call over 100 tables outlasts the Apps proxy's request limit
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const BTN = 'rounded-lg border border-border px-3 py-1.5 text-sm';
const icon = (label, Icon, onClick, disabled) => <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="inline-flex size-7 items-center justify-center rounded border border-border disabled:opacity-40"><Icon size={14} aria-hidden /></button>; // REQ-647: the tile's action icons
const SOFT = new Set(['word_count', 'plural']);

export function tablesOf(draft) {
  const own = Array.isArray(draft?.tables) ? draft.tables : null;
  const list = own || (draft?.plan?.runs || []).flatMap((r) => r.tables || []);
  return list.map((t) => (typeof t === 'string' ? { name: t } : { name: String(t.name || t.table || ''), comment: t.comment || '' })).filter((t) => t.name);
}

// The tables a subdomain list holds; a domain's own tables win when the two differ (a moved table lands in one subdomain).
const smallest = (subs) => subs.reduce((best, s) => (!best || s.tables.length < best.tables.length ? s : best), null);
const dropEmpty = (subs) => subs.filter((s) => s.tables.length);

export function moveTables(domains, from, to, names) {
  const moving = new Set(names);
  return domains.map((d) => {
    if (d.name === from) return { ...d, tables: d.tables.filter((t) => !moving.has(t)), subdomains: dropEmpty(d.subdomains.map((s) => ({ ...s, tables: s.tables.filter((t) => !moving.has(t)) }))) };
    if (d.name !== to) return d;
    const taken = names.filter((t) => !d.tables.includes(t));
    const home = smallest(d.subdomains);
    return { ...d, tables: [...d.tables, ...taken], subdomains: home ? d.subdomains.map((s) => (s === home ? { ...s, tables: [...s.tables, ...taken] } : s)) : d.subdomains };
  });
}

export function closestOf(domain, domains) {
  const others = domains.filter((d) => d.name !== domain.name);
  return (others.find((d) => d.name === domain.closest) || others.reduce((best, d) => (!best || d.tables.length > best.tables.length ? d : best), null))?.name || '';
}

export function mergeDomain(domains, name, into) {
  const small = domains.find((d) => d.name === name);
  if (!small || !domains.some((d) => d.name === into)) return domains;
  return moveTables(domains, name, into, small.tables).filter((d) => d.name !== name);
}

// Names that differ only in case or a plural s (Plant Site, Plant Sites) are one name.
const nameKey = (n) => String(n).trim().toLowerCase().replace(/ies$/, 'y').replace(/([^s])s$/, '$1');
// One batch's answer folded into the domains found so far: same domain name and same subdomain name join their tables.
const sameName = (a, b) => nameKey(a) === nameKey(b);
const joinBy = (list, add, merge) => add.reduce((out, x) => (out.some((y) => sameName(y.name, x.name)) ? out.map((y) => (sameName(y.name, x.name) ? merge(y, x) : y)) : [...out, x]), list);
const union = (a = [], b = []) => [...a, ...b.filter((t) => !a.some((x) => (x?.name ?? x) === (t?.name ?? t)))]; // each table once
const joinDomains = (found, more) => joinBy(found, more, (a, b) => ({ ...a, tables: union(a.tables, b.tables),
  subdomains: joinBy(a.subdomains || [], b.subdomains || [], (s, t) => ({ ...s, tables: union(s.tables, t.tables) })) }));

// The dedupe/merge pass: names that differ only in case join, then the smallest domains fold into their closest until the limit holds.
function mergeDuplicates(found) {
  let out = found.reduce((acc, d) => {
    const same = acc.find((x) => sameName(x.name, d.name));
    return same ? acc.map((x) => (x === same ? joinDomains([x], [{ ...d, name: x.name }])[0] : x)) : [...acc, d];
  }, []);
  while (out.length > DOMAIN_RULES.domain_count.max) {
    const small = out.reduce((best, d) => (!best || d.tables.length < best.tables.length ? d : best), null);
    out = mergeDomain(out, small.name, closestOf(small, out));
  }
  return out;
}

const asDomain = (d) => ({ userNamed: false, ...d, tables: d.tables || [], subdomains: (d.subdomains || []).map((s) => ({ ...s, tables: s.tables || [] })) });

function NameEditor({ label, initial, kind, onSave, onCancel }) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState('');
  const [offer, setOffer] = useState(null);
  const save = (userNamed) => {
    const verdict = validateName(value, kind, userNamed);
    if (verdict.valid) { onSave(verdict.repaired || value.trim(), userNamed); return; }
    setError(problemText(verdict.problems[0], kind));
    const soft = verdict.problems.every((p) => SOFT.has(p));
    setOffer({ repaired: verdict.repaired, keep: soft });
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input dir="auto" aria-label={label} value={value} onKeyDown={(e) => { if (e.key === 'Enter') save(false); else if (e.key === 'Escape') onCancel(); }} onChange={(e) => { setValue(e.target.value); setError(''); setOffer(null); }} className="rounded-lg border border-border px-2 py-1 text-sm" />
      <button type="button" className={BTN} onClick={() => save(false)}>Save name</button>
      <button type="button" className={BTN} onClick={onCancel}>Cancel</button>
      {error && (
        <div role="alert" className="w-full text-sm text-error-fg">
          <PlainMessage text={error} className="text-sm text-error-fg" />
          {offer?.repaired && <button type="button" className={`${BTN} me-2`} onClick={() => onSave(offer.repaired, false)}>Use {offer.repaired}</button>}
          {offer?.keep && <button type="button" className={BTN} onClick={() => save(true)}>Keep my name</button>}
        </div>
      )}
    </div>
  );
}

function Subdomain({ sub, onRename }) {
  const [editing, setEditing] = useState(false);
  return (
    <li data-subdomain={sub.name} className="text-sm">
      {editing
        ? <NameEditor label="Subdomain name" initial={sub.name} kind="subdomain" onSave={(name) => { onRename(name); setEditing(false); }} onCancel={() => setEditing(false)} />
        : (
          <span className="inline-flex flex-wrap items-center gap-2">{sub.name} <span className="text-text-secondary">({sub.tables.length})</span>
            {icon('Rename subdomain', Pencil, () => setEditing(true))}</span>
        )}
    </li>
  );
}

function Domain({ domain, domains, onChange }) {
  const [renaming, setRenaming] = useState(false);
  const [moving, setMoving] = useState(false);
  const [picked, setPicked] = useState([]);
  const others = domains.filter((d) => d.name !== domain.name);
  const [target, setTarget] = useState('');
  const [merging, setMerging] = useState(false);
  const [into, setInto] = useState('');
  const rename = (name, userNamed) => onChange(domains.map((d) => (d.name === domain.name ? { ...d, name, userNamed } : d)));
  const renameSub = (sub, name) => onChange(domains.map((d) => (d.name === domain.name ? { ...d, subdomains: d.subdomains.map((s) => (s === sub ? { ...s, name } : s)) } : d)));
  const move = () => {
    const to = target || others[0]?.name;
    if (!to || !picked.length) return;
    onChange(moveTables(domains, domain.name, to, picked));
    setPicked([]);
    setMoving(false);
  };
  return (
    <li data-domain={domain.name} className="min-w-0 rounded-xl border border-border p-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {renaming
          ? <NameEditor label="Domain name" initial={domain.name} kind="domain" onSave={(name, userNamed) => { rename(name, userNamed); setRenaming(false); }} onCancel={() => setRenaming(false)} />
          : <b className="inline-flex items-center gap-1.5 text-text-primary"><DomainIcon domain={domain.name} size={16} className="text-db-red-fg" />{domain.name}</b>}
        <span data-domain-count className="text-sm text-text-secondary">{plural(domain.tables.length, 'table')}</span>
      </div>
      <div className="flex gap-1">
        {icon('Rename domain', Pencil, () => setRenaming(true), renaming)}
        {icon(`Remove ${domain.name}`, Trash2, () => onChange(domains.filter((d) => d.name !== domain.name)))}
        {icon(`Merge ${domain.name}`, Combine, () => setMerging((on) => !on), !others.length)}
        {icon(`Split ${domain.name}`, Scissors, () => setMoving((on) => !on), !others.length)}
      </div>
      {merging && (
        <div className="space-y-2 rounded-lg border border-border p-3 text-sm">
          <label>Merge into{' '}
            <select aria-label="Merge into" value={into || closestOf(domain, domains)} onChange={(e) => setInto(e.target.value)} className="w-40 max-w-full rounded-lg border border-border px-2 py-1">
              {others.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
            </select></label>{' '}
          <button type="button" className={BTN} onClick={() => onChange(mergeDomain(domains, domain.name, into || closestOf(domain, domains)))}>Merge</button>
        </div>
      )}
      {domain.subdomains.length > 0 && (
        <ul className="space-y-1 ps-4">{domain.subdomains.map((s) => <Subdomain key={s.name} sub={s} onRename={(name) => renameSub(s, name)} />)}</ul>
      )}
      {moving && (
        <div className="space-y-2 rounded-lg border border-border p-3">
          <ul className="max-h-48 overflow-auto text-sm">
            {domain.tables.map((t) => (
              <li key={t}><label><input type="checkbox" aria-label={t} checked={picked.includes(t)}
                onChange={(e) => setPicked((list) => (e.target.checked ? [...list, t] : list.filter((x) => x !== t)))} /> {t}</label></li>
            ))}
          </ul>
          <label className="text-sm">Move to{' '}
            <select aria-label="Move to" value={target || others[0]?.name || ''} onChange={(e) => setTarget(e.target.value)} className="w-40 max-w-full rounded-lg border border-border px-2 py-1">
              {others.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
            </select></label>{' '}
          <button type="button" className={BTN} disabled={!picked.length} onClick={move}>Move</button>
        </div>
      )}
    </li>
  );
}

export default function DomainsStep({ draft, setDraft, settings, onReady, onSettled }) {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [merging, setMerging] = useState(false);
  const [note, setNote] = useState({ skipped: 0, total: 0, merged: null });
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [newName, setNewName] = useState('');
  const [newTables, setNewTables] = useState([]);
  const asked = useRef(0);
  const started = useRef(false);
  const domains = Array.isArray(draft?.domains) ? draft.domains : [];
  const tables = tablesOf(draft);
  const business = draft?.businessName || '';

  const propose = useCallback(async (extra = {}) => {
    const manual = new Set(extra.add || []);
    const mine = ++asked.current;
    const size = chunkSize(tables.length);
    const total = Math.ceil(tables.length / size);
    setLoading(true);
    setError('');
    setNote({ skipped: 0, total, merged: null });
    setProgress({ done: 0, total });
    const post = makeApiPostJson({ token: settings?.token, databricksHost: settings?.databricksHost });
    const ask = async (body) => { // REQ-640: a failed chunk is asked again in halves, down to 1 table, which is asked once more; never silently skipped
      try { return await post(DOMAINS_ROUTE, body); } catch (err) {
        if (body.tables.length < 2) return post(DOMAINS_ROUTE, body);
        const mid = Math.ceil(body.tables.length / 2);
        const a = await ask({ ...body, tables: body.tables.slice(0, mid) });
        const b = await ask({ ...body, tables: body.tables.slice(mid) });
        return { domains: [...(a.domains || []), ...(b.domains || [])] };
      }
    };
    try {
      let found = [];
      let skipped = 0;
      let returned = 0;
      let failure = null;
      for (let i = 0; i < total; i += 1) {
        const keep = joinBy(extra.domains || [], found.map((d) => ({ name: d.name })), (a) => a); // the names found so far keep the chunks consistent
        try {
          const got = await ask({ business_name: business, tables: tables.slice(i * size, (i + 1) * size), ...extra, ...(keep.length ? { domains: keep } : {}) });
          if (mine !== asked.current) return false;
          returned += (got.domains || []).length;
          found = joinDomains(found, got.domains || []);
          setDraft({ domains: found.map(asDomain) }); // each domain shows as soon as its chunk answers
        } catch (err) {
          if (mine !== asked.current) return false;
          skipped += 1;
          failure = err;
        }
        setProgress({ done: i + 1, total });
        setNote({ skipped, total, merged: null });
      }
      if (!found.length) throw failure || new Error('');
      setMerging(true);
      await new Promise((r) => setTimeout(r, 60)); // lets the "Merging" line paint before the pass runs
      if (mine !== asked.current) return false;
      const merged = mergeDuplicates(found);
      setDraft({ domains: merged.map(asDomain).map((d) => (manual.has(d.name) ? { ...d, userNamed: true } : d)) });
      setNote({ skipped, total, merged: total > 1 ? { from: returned, to: merged.length } : null });
      return true;
    } catch (err) {
      if (mine !== asked.current) return false;
      setError(err.message || 'The domains could not be proposed. Try again.');
      return false;
    } finally {
      if (mine === asked.current) { setLoading(false); setMerging(false); }
    }
  }, [settings, business, tables.map((t) => t.name).join('\u0000'), setDraft]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!domains.length) propose();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const namesOk = domains.every((d) => validateName(d.name, 'domain', d.userNamed).valid && d.subdomains.every((s) => validateName(s.name, 'subdomain', d.userNamed).valid || d.userNamed));
  const countProblem = domainCountProblem(domains.length);
  useEffect(() => { onReady?.(!loading && !error && domains.length > 0 && namesOk && !countProblem); }, [onReady, loading, error, domains.length, namesOk, countProblem]);

  useEffect(() => { onSettled?.(!loading && !error && domains.length > 0); }, [onSettled, loading, error, domains.length]); // the shell's Next waits for this, not for valid names

  const add = async (name) => {
    if (newTables.length) { // REQ-647: picked tables make the domain locally, moved out of their old domains
      const moving = new Set(newTables);
      const left = domains.map((d) => ({ ...d, tables: d.tables.filter((t) => !moving.has(t)), subdomains: dropEmpty(d.subdomains.map((s) => ({ ...s, tables: s.tables.filter((t) => !moving.has(t)) }))) })).filter((d) => d.tables.length);
      setDraft({ domains: [...left, asDomain({ name, userNamed: true, tables: newTables })] });
      setAdding(false); setNewName(''); setNewTables([]);
      return;
    }
    const ok = await propose({ add: [name], domains: domains.map((d) => ({ name: d.name, user_named: d.userNamed, tables: d.tables })) });
    if (ok) { setAdding(false); setNewName(''); }
  };
  const tryAdd = () => {
    const verdict = validateName(newName, 'domain', false);
    if (!verdict.valid) { setAddError(problemText(verdict.problems[0], 'domain')); return; }
    if (domains.some((d) => d.name.toLowerCase() === newName.trim().toLowerCase())) { setAddError('That domain is already in the list.'); return; }
    setAddError('');
    add(newName.trim());
  };

  const subCount = domains.reduce((n, d) => n + d.subdomains.length, 0);
  const total = domains.reduce((n, d) => n + d.tables.length, 0);
  const smallNames = domains.filter((d) => d.tables.length < MERGE_BELOW_TABLES && closestOf(d, domains)).map((d) => d.name);
  return (
    <section data-wiz-step="domains" className="space-y-4">
      {loading && (
        <BusyNote bar hint="This step takes about a minute." done={progress.done} total={progress.total} className="text-sm text-text-primary" text={merging ? 'Merging duplicate domains' : progress.total > 1 ? `Grouping tables: chunk ${Math.min(progress.done + 1, progress.total)} of ${progress.total}` : `Grouping ${plural(tables.length, 'table')} into domains`} />
      )}
      {!loading && error && (
        <div role="alert" className="space-y-2">
          <PlainMessage text={error} className="text-sm text-error-fg" />
          <button type="button" className={BTN} onClick={() => propose()}>Try again</button>
        </div>
      )}
      {!error && domains.length > 0 && (
        <>
          <p data-wiz-domains-summary="" className="text-sm text-text-primary">{plural(domains.length, 'domain')}, {plural(subCount, 'subdomain')}, {plural(total, 'table')}{loading ? ' so far' : ''}</p>
          {!loading && note.merged && note.merged.from > note.merged.to && <p data-domains-dedupe className="text-sm text-text-secondary">{note.merged.from} found, merged to {note.merged.to}.</p>}
          {!loading && note.skipped > 0 && <p data-domains-skipped role="note" className="text-sm text-text-secondary">{note.skipped} of {note.total} chunks skipped: the model did not answer for them, so their tables are not grouped yet. Add a domain to regroup.</p>}
          <p className="text-sm text-text-secondary">{problemText('word_count', 'domain')} {problemText('word_count', 'subdomain')}</p>
          {smallNames.length > 0 && <p data-domains-small-hint className="text-sm text-text-secondary">{smallNames.join(', ')} {smallNames.length === 1 ? 'has' : 'have'} fewer than {MERGE_BELOW_TABLES} tables. Merge {smallNames.length === 1 ? 'it' : 'them'} into the closest domain.</p>}
          <ul data-wiz-domains-grid="" className="grid grid-cols-[repeat(auto-fit,minmax(calc((100%_-_3rem)/5),1fr))] gap-3">{domains.map((d) => <Domain key={d.name} domain={d} domains={domains} onChange={(next) => setDraft({ domains: next })} />)}</ul>
          {domains.length > DOMAIN_RULES.domain_count.max && <p role="alert" className="text-sm text-error-fg">{countProblem}</p>} {/* the shell's Next accepts fewer than the minimum, so only the maximum is shown as a refusal */}
          {adding ? (
            <div className="flex flex-wrap items-center gap-2">
              <input dir="auto" aria-label="New domain name" value={newName} onChange={(e) => { setNewName(e.target.value); setAddError(''); }} className="rounded-lg border border-border px-2 py-1 text-sm" />
              <ul className="max-h-40 w-full overflow-auto text-sm">
                {tables.map((t) => <li key={t.name}><label><input type="checkbox" aria-label={t.name} checked={newTables.includes(t.name)} onChange={(e) => setNewTables((l) => (e.target.checked ? [...l, t.name] : l.filter((x) => x !== t.name)))} /> {t.name}</label></li>)}
              </ul>
              <button type="button" className={BTN} onClick={tryAdd}>Add</button>
              <button type="button" className={BTN} onClick={() => { setAdding(false); setAddError(''); }}>Cancel</button>
              {addError && <PlainMessage role="alert" text={addError} className="w-full text-sm text-error-fg" />}
            </div>
          ) : (
            <div className="flex gap-2">
              <button type="button" className={`${BTN} px-6 py-3`} onClick={() => setAdding(true)}>Add domain</button>
              <button type="button" className={BTN} onClick={() => setDraft({ domains: [] })}>Remove all</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
