// REQ-578: Your use cases (Match path): the use cases pasted ("name: description" per line), uploaded (CSV, XLSX, TXT)
// or copied from a previous run. Writes draft.useCases and draft.useCaseSource.
// Props (lib/startWizard.js): draft, setDraft, settings, apiFetch, onReady.
import { useEffect, useRef, useState } from 'react';
import { MATCH_INPUT_MAX } from '../../lib/startWizard';
import { numberUseCases, parseUseCaseText, useCaseLines, useCasesOfFile } from '../../lib/matchReport';
import { notUsedPhrases } from '../../lib/matchPhrases';
import { formatWhen } from '../../lib/formatWhen';
import BusyNote from '../BusyNote';
import { readSessionsShortThenFull } from '../../lib/sessionsRead';
import { PlainMessage } from '../TechnicalDetails';

const field = 'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-primary';
const button = 'rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-text-primary hover:border-db-red';

export default function MatchUseCasesStep({ draft, setDraft, settings, apiFetch, onReady }) {
  const [items, setItems] = useState(() => (draft.useCases || []).map((u) => ({ name: u.name, description: u.description || '' })));
  const [text, setText] = useState(() => useCaseLines(items));
  const [source, setSource] = useState(draft.useCaseSource || 'paste');
  const [problem, setProblem] = useState('');
  const [runs, setRuns] = useState(null);
  const [runsOpen, setRunsOpen] = useState(false);
  const [runsError, setRunsError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const reading = useRef(null);
  const runsAbort = useRef(new AbortController());
  useEffect(() => { runsAbort.current = new AbortController(); return () => runsAbort.current.abort(); }, []);
  const live = useRef({});
  live.current = { setDraft, onReady, draft };

  const { total, useCases } = numberUseCases(items);
  const ready = useCases.length > 0;
  const notUsed = notUsedPhrases(text);

  const write = (list, from) => setDraft({ useCases: numberUseCases(list).useCases, useCaseSource: from });
  useEffect(() => { write(items, source); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { live.current.onReady?.(ready); }, [ready]);
  useEffect(() => () => reading.current?.abort(), []);

  const take = (list, from, fill = true) => { setItems(list); setSource(from); write(list, from); if (fill) setText(useCaseLines(list)); };
  const edit = (value) => { const list = parseUseCaseText(value); setText(value); setItems(list); setSource('paste'); write(list, 'paste'); setProblem(''); };

  const upload = async (event) => {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setProblem('');
    try {
      const list = await useCasesOfFile(file);
      if (!list.length) { setProblem(`${file.name} holds no use cases. Put one use case on each line, or a name column and a description column.`); return; }
      take(list, 'upload');
    } catch (err) {
      setProblem(`go/inspire could not read ${file.name}: ${err && err.message ? err.message : 'the file is not readable'}.`);
    }
  };

  const openRuns = async () => {
    const next = !runsOpen;
    setRunsOpen(next);
    if (!next || runs) return;
    setRunsError('');
    try {
      const scope = { inspire_database: settings.inspireDatabase, warehouse_id: settings.warehouseId };
      reading.current = new AbortController();
      const signal = AbortSignal.any([runsAbort.current.signal, reading.current.signal]);
      const apiRead = async (url, all, readSignal) => {
        try {
          const got = await apiFetch(url, { signal: readSignal });
          if (!all || Array.isArray(got.sessions)) setRuns(got.sessions || []);
        } catch (err) {
          if (!all) throw err;
        }
      };
      await readSessionsShortThenFull(apiRead, scope, { signal });
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      setRuns([]);
      setRunsError(err && err.message ? err.message : 'go/inspire could not read your runs.');
    }
  };

  const pickRun = async (run) => {
    setBusy(true);
    setProblem('');
    try {
      const sid = String(run.session_id);
      const q = new URLSearchParams({ inspire_database: settings.inspireDatabase, warehouse_id: settings.warehouseId, session_id: sid });
      const got = await apiFetch(`/api/inspire/usecases?${q}`);
      const list = (got.usecases || []).filter((r) => r.session_id == null || String(r.session_id) === sid)
        .map((r) => ({ name: r.Name || r.name || r.use_case || '', description: r.statement || r.Statement || '' })).filter((u) => String(u.name).trim());
      if (!list.length) { setProblem(`Run ${run.business_name || sid} has no use cases to copy.`); return; }
      take(list, 'run');
      setRunsOpen(false);
    } catch (err) {
      setProblem(err && err.message ? err.message : 'go/inspire could not read the use cases of that run.');
    } finally { setBusy(false); }
  };

  return (
    <section data-wiz-step="usecases" className="space-y-5">
      <div>
        <label htmlFor="match-use-cases" className="block text-sm font-medium text-text-primary">Your use cases</label>
        <p className="mt-0.5 text-xs text-text-secondary">One use case on each line, as name: description. Up to {MATCH_INPUT_MAX}.</p>
        <textarea id="match-use-cases" dir="auto" aria-label="Your use cases" rows={8} value={text} onChange={(e) => edit(e.target.value)}
          placeholder={'Forecast weekly demand: Predict units per store and week\nReduce customer churn'} className={`${field} mt-1 font-mono`} />
        <p className="mt-1 text-sm text-text-secondary" aria-live="polite">
          {useCases.length === 1 ? '1 use case read' : `${useCases.length} use cases read`}
          {useCases.length === 0 && <span className="ms-2 text-text-primary">Add at least one use case to continue</span>}
          {total > MATCH_INPUT_MAX && <span className="text-warning-fg"> . Only the first {MATCH_INPUT_MAX} of {total} are kept.</span>}
        </p>
      </div>
      {notUsed.map((phrase) => (
        <div key={phrase} data-not-used="" className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-border px-3 py-2 text-sm">
          <span className="text-text-primary">Not used yet: {phrase}</span>
          <button data-variant="secondary" type="button" className={button} onClick={() => edit(`${text.replace(/\s+$/, '')}\n${phrase}`)}>Add as use case</button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <button data-variant="secondary" type="button" className={button} onClick={() => fileRef.current && fileRef.current.click()}>Upload a file</button>
        <input ref={fileRef} type="file" accept=".csv,.xlsx,.txt" hidden aria-label="Upload use cases (CSV, XLSX or TXT)" onChange={upload} />
        <button data-variant="secondary" type="button" className={button} aria-expanded={runsOpen} onClick={openRuns}>From a previous run</button>
        <span className="text-xs text-text-secondary">CSV, XLSX or TXT: a name column, then a description column.</span>
      </div>
      {runsOpen && (
        <div className="max-h-60 space-y-1 overflow-auto rounded-lg border border-border p-2" data-match-runs="">
          {runs === null && <BusyNote inline text="Reading your runs..." className="text-sm text-text-secondary" />}
          {runsError && <PlainMessage text={runsError} className="text-sm text-db-red-fg" />}
          {runs && !runs.length && !runsError && <p className="text-sm text-text-secondary">No runs yet.</p>}
          {(runs || []).map((run) => (
            <button data-variant="secondary" key={run.session_id} type="button" disabled={busy} onClick={() => pickRun(run)}
              className="flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-start text-sm hover:bg-surface">
              <span className="text-text-primary">{run.business_name || `Run ${run.session_id}`}</span>
              <span className="text-xs text-text-secondary">{formatWhen(run.create_at)}</span>
            </button>
          ))}
        </div>
      )}
      {problem && <p role="alert" className="text-sm text-db-red-fg">{problem}</p>}
    </section>
  );
}
