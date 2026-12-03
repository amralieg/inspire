// REQ-587 W5: Links between tables. Proposed from declared Unity Catalog keys first, then obvious name matches (never a bare id, code, status or
// type column). Each link shows From, To (catalog.schema.table.column) and Found by. The person removes wrong links or adds missing ones.
// draft.joins keeps every link ({ from, to, source, removed? }, as the launch reads them); draft.removed_links lists the removed ones as
// [{ from, to }] 4-part names, so a removed link stays removed when the step is opened again and the run never re-adds it.
import { useEffect } from 'react';
import WizardJoins, { linkPart } from './WizardJoins';

const flatPlanTables = (plan) => [...new Set((plan?.runs || []).flatMap((r) => (r.tables || []).map((t) => (typeof t === 'string' ? t : t.table))))];

export default function LinksStep({ draft, setDraft, settings, onReady, launchParams }) {
  const tables = Array.isArray(draft.tables) && draft.tables.length ? draft.tables : flatPlanTables(draft.plan);
  const joins = draft.joins || [];
  const removedLinks = draft.removed_links || [];

  // Ready only when the link read has settled: WizardJoins writes draft.joinsLoading (true while it reads, false when done).
  const done = tables.length < 2 || draft.joinsLoading === false;
  useEffect(() => { onReady?.(done); }, [onReady, done]);

  // Every write to the joins also writes draft.removed_links in the same update: the joins marked removed, plus earlier ones not yet read
  // back, minus any link that is kept again.
  const setJoins = (patch) => setDraft((prev) => {
    const next = typeof patch === 'function' ? patch(prev) : patch;
    const all = next.joins || [];
    const same = (j, r) => (linkPart(j.from) === r.from && linkPart(j.to) === r.to) || (linkPart(j.from) === r.to && linkPart(j.to) === r.from);
    const out = all.filter((j) => j.removed).map((j) => ({ from: linkPart(j.from), to: linkPart(j.to) }));
    for (const r of prev.removed_links || []) if (!all.some((j) => same(j, r)) && !out.some((o) => o.from === r.from && o.to === r.to)) out.push(r);
    return { ...next, removed_links: out };
  });

  return (
    <section data-wiz-step="links" className="space-y-4">
      <p className="text-sm text-text-secondary">Best effort from declared keys first, then obvious key names. Remove wrong links or add missing ones. A link you remove is never added back.</p>
      {tables.length < 2
        ? <p data-wiz-links-none="" className="text-sm text-text-secondary">Pick at least two tables to see links.</p>
        : <WizardJoins linksMode tables={tables} joins={joins} setJoins={setJoins} settings={settings} removedLinks={removedLinks}
          inspireDatabase={launchParams?.()['02_inspire_database']} />}
    </section>
  );
}
