// REQ-587 W6: domains and subdomains. POST /api/inspire/domains/propose groups the tables; the person renames, adds manual domains, moves tables
// and merges small domains. Every name goes through the shared validator (app/shared/domainRules.mjs); there is no other one.
// Props (lib/startWizard.js): draft, setDraft, settings, apiFetch, onReady. Reads draft.tables ([{ name, comment? }] or names) or the tables of
// draft.plan.runs; writes draft.domains = [{ name, userNamed, tables: [name], subdomains: [{ name, tables: [name] }], closest? }].
import { useCallback, useEffect, useRef, useState } from 'react';
import { makeApiPostJson } from '../../lib/apiClient';
import { smallDomainsHint } from '../../lib/startWizard';
import { askDomains, proposeChunks, dropEmpty, joinBy, mergeDuplicates, moveTables, closestOf, mergeDomain } from '../../lib/domainsAsk.js';
export { moveTables, closestOf, mergeDomain };
import { DOMAIN_RULES, MERGE_BELOW_TABLES, domainCountProblem, problemText, validateName } from '../../../../shared/domainRules.mjs';
import { PlainMessage } from '../TechnicalDetails';
import BusyNote from '../BusyNote';
import DomainIcon from '../DomainIcon';
import { Combine, Pencil, Scissors, Trash2 } from 'lucide-react';

export const DOMAINS_ROUTE = '/api/inspire/domains/propose';
const chunkSize = (n) => Math.min(100, Math.max(8, Math.ceil(n / 6))); // tables per request: about 6 answers show progress; a model call over 100 tables outlasts the Apps proxy's request limit
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const BTN = 'rounded-lg border border-border px-3 py-1.5 text-sm';
const icon = (label, Icon, onClick, disabled) => <button data-variant="secondary" type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="inline-flex size-7 items-center justify-center rounded border border-border disabled:opacity-40"><Icon size={14} aria-hidden /></button>; // REQ-647: the tile's action icons
const SOFT = new Set(['word_count', 'plural']);

export function tablesOf(draft) {
  const own = Array.isArray(draft?.tables) ? draft.tables : null;
  const list = own || (draft?.plan?.runs || []).flatMap((r) => r.tables || []);
  return list.map((t) => (typeof t === 'string' ? { name: t } : { name: String(t.name || t.table || ''), comment: t.comment || '' })).filter((t) => t.name);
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
      <button data-variant="secondary" type="button" className={BTN} onClick={() => save(false)}>Save name</button>
      <button data-variant="secondary" type="button" className={BTN} onClick={onCancel}>Cancel</button>
      {error && (
        <div role="alert" className="w-full text-sm text-error-fg">
          <PlainMessage text={error} className="text-sm text-error-fg" />
          {offer?.repaired && <button data-variant="secondary" type="button" className={`${BTN} me-2`} onClick={() => onSave(offer.repaired, false)}>Use {offer.repaired}</button>}
          {offer?.keep && <button data-variant="secondary" type="button" className={BTN} onClick={() => save(true)}>Keep my name</button>}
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
        {domain.subdomains.length > 0 && <span data-domain-subcount className="text-sm text-text-secondary">{plural(domain.subdomains.length, 'subdomain')}</span>} {/* REQ-647: the tile's short info */}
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
          <button data-variant="secondary" type="button" className={BTN} onClick={() => onChange(mergeDomain(domains, domain.name, into || closestOf(domain, domains)))}>Merge</button>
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
          <button data-variant="secondary" type="button" className={BTN} disabled={!picked.length} onClick={move}>Move</button>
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
    try {
      const ask = (body) => askDomains(post, DOMAINS_ROUTE, { business_name: business, ...extra, ...body });
      const keepOf = (found) => joinBy(extra.domains || [], found.map((d) => ({ name: d.name })), (x) => x); // the names found so far keep the chunks consistent
      const onAnswer = (found, done, skippedNow) => {
        if (mine !== asked.current) return false;
        setDraft({ domains: found.map(asDomain) }); // each domain shows as soon as its chunk answers
        setProgress({ done, total });
        setNote({ skipped: skippedNow, total, merged: null });
        return true;
      };
      const { found, skipped, returned, failure } = await proposeChunks({ tables, size, ask, keepOf, onAnswer });
      if (mine !== asked.current) return false;
      if (!found.length) throw failure || new Error(tables.length ? '' : 'No readable tables picked: go back to Data and pick tables you can read.'); // a retry cannot help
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
        <BusyNote bar done={progress.done} total={progress.total} className="text-sm text-text-primary" text={merging ? 'Merging duplicate domains' : progress.total > 1 ? `Grouping tables: chunk ${Math.min(progress.done + 1, progress.total)} of ${progress.total}` : `Grouping ${plural(tables.length, 'table')} into domains`} />
      )}
      {!loading && error && (
        <div role="alert" className="space-y-2">
          <PlainMessage text={error} className="text-sm text-error-fg" />
          {tables.length > 0 && <button data-variant="secondary" type="button" className={BTN} onClick={() => propose()}>Try again</button>}
        </div>
      )}
      {!error && (domains.length > 0 || !loading) && (
        <>
          <p data-wiz-domains-summary="" className="text-sm text-text-primary">{plural(domains.length, 'domain')}, {plural(subCount, 'subdomain')}, {plural(total, 'table')}{loading ? ' so far' : ''}</p>
          {!loading && note.merged && <p data-domains-dedupe className="text-sm text-text-secondary">{note.merged.from} found, merged to {note.merged.to}.</p>}
          {!loading && note.skipped > 0 && <p data-domains-skipped role="note" className="text-sm text-text-secondary">{note.skipped} of {note.total} chunks skipped: the model did not answer for them, so their tables are not grouped yet. Add a domain to regroup.</p>}
          <p className="text-sm text-text-secondary">{problemText('word_count', 'domain')} {problemText('word_count', 'subdomain')}</p>
          {smallNames.length > 0 && <p data-domains-small-hint className="text-sm text-text-secondary">{smallDomainsHint(smallNames, MERGE_BELOW_TABLES)}</p>}
          <ul data-wiz-domains-grid="" className="grid grid-cols-[repeat(auto-fit,minmax(calc((100%_-_3rem)/5),1fr))] gap-3">{domains.map((d) => <Domain key={d.name} domain={d} domains={domains} onChange={(next) => setDraft({ domains: next })} />)}{!loading && !adding && <li data-domain-add="" className="flex"><button data-variant="secondary" type="button" aria-label="Add domain" className={`${BTN} flex min-h-24 w-full items-center justify-center text-3xl`} onClick={() => setAdding(true)}>+</button></li>}</ul>
          {domains.length > DOMAIN_RULES.domain_count.max && <p role="alert" className="text-sm text-error-fg">{countProblem}</p>} {/* the shell's Next accepts fewer than the minimum, so only the maximum is shown as a refusal */}
          {adding ? (
            <div className="flex flex-wrap items-center gap-2">
              <input dir="auto" aria-label="New domain name" value={newName} onChange={(e) => { setNewName(e.target.value); setAddError(''); }} className="rounded-lg border border-border px-2 py-1 text-sm" />
              <ul className="max-h-40 w-full overflow-auto text-sm">
                {tables.map((t) => <li key={t.name}><label><input type="checkbox" aria-label={t.name} checked={newTables.includes(t.name)} onChange={(e) => setNewTables((l) => (e.target.checked ? [...l, t.name] : l.filter((x) => x !== t.name)))} /> {t.name}</label></li>)}
              </ul>
              <button data-variant="secondary" type="button" className={BTN} onClick={tryAdd}>Add</button>
              <button data-variant="secondary" type="button" className={BTN} onClick={() => { setAdding(false); setAddError(''); }}>Cancel</button>
              {addError && <PlainMessage role="alert" text={addError} className="w-full text-sm text-error-fg" />}
            </div>
          ) : (
            <div className="flex gap-2">
              <button data-variant="secondary" type="button" className={BTN} onClick={() => setDraft({ domains: [] })}>Remove all</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
