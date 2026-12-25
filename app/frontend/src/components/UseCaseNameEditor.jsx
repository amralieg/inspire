import { useState } from 'react';
import { Loader2, Pencil } from 'lucide-react';
import { PlainMessage } from './TechnicalDetails';
import SaveButton from './SaveButton';
import { NAME_MAX, NAME_TEXT_CLASS } from '../lib/useCaseRename';

export function UseCaseNameTitle({ text, rename }) {
  const { editing, value, busy, error, setField, blur, commit, leave } = rename;
  // REQ-453: the pencil follows the last word of the name, inline, so it never sits at the far edge of the card.
  if (!editing) return <span className="min-w-0"><h3 dir="auto" className={`${NAME_TEXT_CLASS} inline ${rename.canRename ? 'pe-14' : ''}`}>{text}</h3><UseCaseRenameButton text={text} rename={rename} overlap /></span>;
  return (
    <span className="flex flex-col gap-1 min-w-0 flex-1 basis-full sm:basis-auto" data-use-case-name-editor="">
      <span className="inline-flex items-center gap-2 min-w-0">
        <input
          ref={setField}
          dir="auto"
          aria-label={`Use case name for ${text}`}
          defaultValue={value}
          maxLength={NAME_MAX}
          disabled={busy}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') { e.preventDefault(); commit(e.currentTarget.value); }
            if (e.key === 'Escape') { e.preventDefault(); leave(); }
          }}
          onBlur={(e) => blur(e.currentTarget.value)}
          className={`${NAME_TEXT_CLASS} min-w-0 flex-1 bg-transparent border-b border-primary-solid/60 outline-none disabled:opacity-60`}
        />
        {busy && (
          <span role="status" data-saving="" className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary shrink-0">
            <Loader2 size={14} className="animate-spin" aria-hidden />Saving…
          </span>
        )}
      </span>
      {error && <PlainMessage as="p" text={error} role="alert" dir="auto" className="text-xs text-error-fg" />}
    </span>
  );
}

// overlap (FX-87): the title keeps 3.5rem of end padding and the pencil sits in it (negative start margin), so it can never wrap onto a line of its own.
// REQ-770 / T-651-01: the one Edit face (pencil + the word Edit, 4.5:1); the name Edit and the value box Edit share this class string and EDIT_ICON, no per-site overrides.
export const EDIT_BTN = 'inline-flex shrink-0 items-center align-middle rounded-md border border-border-strong min-h-7 px-2 py-1 bg-surface !text-text-primary text-sm font-semibold hover:bg-bg-subtle transition-smooth';
export const EDIT_ICON = 'me-1 bg-surface !text-text-primary';

export function UseCaseRenameButton({ text, rename, overlap = false }) {
  if (!rename.canRename || rename.editing) return null;
  return (
    <button data-variant="secondary" type="button" aria-label={`Rename ${text}`} title="Rename this use case" onClick={(e) => { e.stopPropagation(); rename.start(e); }} onKeyDown={(e) => e.stopPropagation()}
      className={`${overlap ? '-ms-14' : 'ms-1'} ${EDIT_BTN}`}>
      <Pencil size={14} aria-hidden className={EDIT_ICON} />Edit
    </button>
  );
}

export function UseCaseNameNotes({ name, originalName = '', onSave, liveAppStale = false, onUpdateLiveApp }) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const renamed = Boolean(originalName) && originalName !== name;
  const run = async (key, action) => {
    setBusy(key);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err?.message || 'Could not save the name.');
    } finally {
      setBusy('');
    }
  };
  const showLive = liveAppStale && typeof onUpdateLiveApp === 'function';
  if (!renamed && !showLive) return null;

  return (
    <div className="px-4 pt-3 space-y-1" data-use-case-name-notes="">
      {renamed && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-text-tertiary">
          <span>Catalogue name: {originalName}</span>
          <SaveButton busy={busy === 'reset'} busyLabel="Saving…" disabled={busy !== ''} why="Wait for the current step to finish."
            onClick={() => run('reset', () => onSave(''))}
            className="rounded-md px-2 py-1 text-xs text-text-secondary hover:bg-bg-subtle disabled:opacity-40">
            Use catalogue name
          </SaveButton>
        </div>
      )}
      {showLive && (
        <SaveButton busy={busy === 'live'} busyLabel="Updating the live App…" disabled={busy !== ''} why="Wait for the current step to finish."
          onClick={() => run('live', () => onUpdateLiveApp())}
          className="mt-1 rounded-md border border-border px-3 py-1.5 text-sm font-semibold text-text-primary disabled:opacity-40">
          Update the live App to show the new name
        </SaveButton>
      )}
      {error && <PlainMessage as="p" text={error} role="alert" dir="auto" className="text-xs text-error-fg" />}
    </div>
  );
}
