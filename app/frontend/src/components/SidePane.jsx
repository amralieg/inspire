import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import BodyPortal from './BodyPortal';
import PaneResizer from './PaneResizer';
import { SCRIM_STYLE } from './ModalDialog';
import { useModal } from './useModal';
import { clampSidePane, loadSidePane, saveSidePane, sidePaneLimits } from '../lib/sidePane';

// RUN-3: a resizable pane docked to the end edge. Drag the handle or press Arrow keys (Home/End: min/max); the width is clamped to the
// viewport and saved per person. Modal (the page behind is inert, Tab stays inside, Escape or Close returns focus to the opener).
// Below 768 px it is a full-width sheet: the body scrolls and the `actions` footer stays pinned, so nothing covers the actions.
export default function SidePane({ label, userKey = '', onClose, closeLabel = 'Close', actions = null, children, ...rest }) {
  const panel = useRef(null);
  const [viewport, setViewport] = useState(() => window.innerWidth);
  const [width, setWidth] = useState(() => loadSidePane(userKey, window.innerWidth));
  useModal(panel, onClose);
  useEffect(() => {
    const onResize = () => setViewport(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const limits = sidePaneLimits(userKey, viewport);
  const shown = clampSidePane(width, userKey, viewport);
  useEffect(() => { saveSidePane(userKey, width, window.innerWidth); }, [userKey, width]);
  return (
    <BodyPortal>
      <div className="fixed inset-x-0 inset-y-0 z-overlay flex justify-end" {...rest}>
        <button data-variant="secondary" type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 cursor-default" style={SCRIM_STYLE} onClick={onClose} />
        <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} data-side-pane="" style={{ '--pane-width': `${shown}px` }}
          className="drawer-enter relative flex h-full w-full flex-col border-s border-border bg-surface shadow-e3 outline-none md:w-[var(--pane-width)]">
          <PaneResizer width={shown} onWidth={(next) => setWidth(clampSidePane(next, userKey, window.innerWidth))} limits={limits} grows={-1}
            label="Resize this panel" data-side-pane-resizer="" className="absolute inset-y-0 -start-1.5 z-10" />
          <div className="flex shrink-0 items-start gap-3 border-b border-border px-5 py-4">
            <h2 className="min-w-0 flex-1 text-base font-bold text-text-primary">{label}</h2>
            <button data-variant="secondary" type="button" onClick={onClose} aria-label={closeLabel} title="Close (Esc)" className="rounded-md p-1.5 text-text-secondary hover:bg-bg-subtle">
              <X size={16} />
            </button>
          </div>
          <div data-side-pane-body="" className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
          {actions && <div data-side-pane-actions="" className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border bg-panel px-5 py-3">{actions}</div>}
        </div>
      </div>
    </BodyPortal>
  );
}
