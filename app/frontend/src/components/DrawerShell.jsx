import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import BodyPortal from './BodyPortal';
import { SCRIM_STYLE } from './ModalDialog';
import PaneResizer from './PaneResizer';
import { DRAWER_WIDTH, loadPaneWidth, paneWidth, savePaneWidth } from '../lib/paneWidth';
import { focusOpener, useModal } from './useModal';

const WIDE = '(min-width: 768px)';

function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const media = window.matchMedia(WIDE);
    const update = () => setWide(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return wide;
}

const KEEP_OPEN = '[aria-modal="true"], [role="menu"], [role="listbox"], [data-radix-popper-content-wrapper]';

export default function DrawerShell({ label, closeLabel, closeButtonLabel = 'Close', focusKey = null, focusOnOpen = true, onClose, title, actions = null, below = null, footer = null, center = false, fixed = false, side = false, dock = null, bodyRef = null, railRef = null, bodyProps = {}, children, ...rest }) {
  const panelRef = useRef(null);
  const openerRef = useRef(null);
  const openedByPerson = useRef(false);
  // Capture the opener before useModal moves focus into the panel. Effects run in declaration order, so a capture placed
  // after useModal would record the drawer's own first control, which is gone when the drawer closes (focus lost to body).
  useEffect(() => {
    openerRef.current = document.activeElement;
    openedByPerson.current = openerRef.current instanceof HTMLElement && openerRef.current !== document.body;
    return () => {
      focusOpener(openerRef.current);
    };
  }, []);
  // A modal drawer (not side) traps Tab while it is open; its Escape stays in the handler below.
  useModal(panelRef, onClose, { enabled: !side, escape: false, hide: false });
  const wide = useWide();
  const docked = Boolean(side && dock && wide);
  const [width, setWidth] = useState(() => loadPaneWidth(DRAWER_WIDTH));
  useEffect(() => { if (!center && !fixed) savePaneWidth(DRAWER_WIDTH, width); }, [width, center, fixed]);

  useEffect(() => {
    if (openedByPerson.current && focusOnOpen) panelRef.current?.focus({ preventScroll: true });
  }, [focusKey]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (side && document.querySelector('[aria-modal="true"]')) return;
      e.preventDefault();
      onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, side]);

  useEffect(() => {
    if (!side || docked) return undefined;
    const onDown = (e) => {
      const target = e.target;
      if (!(target instanceof Element) || !target.isConnected) return;
      if (panelRef.current?.contains(target)) return;
      if (openerRef.current instanceof Element && openerRef.current.contains(target)) return;
      if (target.closest(KEEP_OPEN)) return;
      onClose?.();
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [onClose, side, docked]);

  const panel = (
    <>
      {!side && <button data-variant="secondary" type="button" aria-label={closeLabel} className="absolute inset-0 bg-black/40 cursor-default" style={SCRIM_STYLE} onClick={onClose} />}
    <div
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-modal={side ? 'false' : 'true'}
      aria-label={label}
      className={`relative flex ${fixed ? '' : 'w-full'} flex-col bg-surface shadow-e3 outline-none ${side ? 'pointer-events-auto' : ''} ${
        fixed ? 'h-[min(820px,98vh)] w-[min(1280px,94vw)] rounded-lg border border-border dialog-enter'
        : center ? 'max-h-[92dvh] max-w-[44rem] rounded-lg border border-border dialog-enter'
          : `drawer-enter h-full border-s border-border md:w-[var(--drawer-width)] ${side ? 'md:max-w-[40vw]' : 'md:max-w-[calc(100vw-3rem)]'}`}`}
      style={center || fixed ? undefined : { '--drawer-width': `${width}px` }}
    >
      {!center && !fixed && (
        <PaneResizer width={width} onWidth={(next) => setWidth(paneWidth(DRAWER_WIDTH, next))} limits={DRAWER_WIDTH} grows={-1}
          label="Resize this panel" data-drawer-resizer="" className="absolute inset-y-0 -start-1.5 z-10" />
      )}
      <div className={`shrink-0 border-b border-border px-6 ${fixed ? 'pt-2 pb-1.5' : 'pt-5 pb-4'}`}>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">{title}</div>
          <div className="flex shrink-0 items-center gap-1">
            {actions}
            <button data-variant="secondary" type="button" onClick={onClose} className="rounded-md p-1.5 text-text-secondary hover:bg-bg-subtle" aria-label={closeButtonLabel} title="Close (Esc)">
              <X size={16} />
            </button>
          </div>
        </div>
        {below && <div className={docked ? 'md:max-h-[12dvh] md:overflow-y-auto' : undefined}>{below}</div>}
      </div>

      {/* REQ-1542 option A: with railRef the panel keeps a side column for the step list (a portal target), above the body on a narrow screen. */}
      {(() => {
        const body = (
          <div ref={bodyRef} className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5${railRef ? ' min-w-0' : ''}`} {...bodyProps}>
            {children}
          </div>
        );
        return railRef ? (
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <aside ref={railRef} data-wizard-rail="" className="shrink-0 overflow-y-auto border-b border-border px-6 py-3 md:w-56 md:border-b-0 md:border-e md:px-4 md:py-5" />
            {body}
          </div>
        ) : body;
      })()}

      {footer && (
        <div className={`shrink-0 flex flex-wrap items-center justify-end gap-2 border-t border-border bg-panel px-4 ${fixed ? 'py-1.5' : 'py-3'}`}>
          {footer}
        </div>
      )}
    </div>
    </>
  );
  if (docked) return createPortal(<div className="flex h-full min-h-0 md:shrink-0" {...rest}>{panel}</div>, dock);
  return (
    <BodyPortal>
      <div className={`fixed inset-0 flex ${side ? 'z-drawer pointer-events-none' : 'z-overlay'} ${center || fixed ? 'items-center justify-center p-4' : 'justify-end'}`} {...rest}>
        {panel}
      </div>
    </BodyPortal>
  );
}
