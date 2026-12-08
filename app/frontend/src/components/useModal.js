import { useEffect, useRef } from 'react';

const FOCUSABLE = ':is(a[href], button, input, select, textarea, [tabindex]):not([disabled], [tabindex="-1"])';

// Modal dialogs open over one another. Only the one on top reacts to Escape and to Tab, so one Escape closes one dialog.
const openStack = [];

// Shared modal behaviour: Escape closes, focus moves in on open and returns to the opener on close, and Tab stays inside the
// panel while it is open and on top. `enabled` turns the whole behaviour off (for non-modal drawers); `escape` and `trap` split it.
export function useModal(panel, onClose, { enabled = true, escape = true, trap = true } = {}) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => {
    if (!enabled) return undefined;
    const token = {};
    openStack.push(token);
    const opener = document.activeElement;
    // The page behind a modal is inert and hidden from assistive tech; each modal undoes only what it set (they nest).
    const hidden = [...document.body.children].filter((el) => !el.contains(panel.current) && !el.inert && el.getAttribute('aria-hidden') !== 'true');
    hidden.forEach((el) => { el.inert = true; el.setAttribute('aria-hidden', 'true'); });
    if (panel.current && !panel.current.contains(document.activeElement)) {
      (panel.current.querySelector(FOCUSABLE) || panel.current).focus({ preventScroll: true });
    }
    const onKey = (e) => {
      if (openStack[openStack.length - 1] !== token) return;
      if (e.key === 'Escape') {
        if (!escape || e.defaultPrevented) return;
        e.preventDefault();
        closeRef.current?.();
        return;
      }
      if (e.key !== 'Tab' || !trap || !panel.current) return;
      const items = [...panel.current.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length);
      if (!items.length) { e.preventDefault(); panel.current.focus(); return; }
      const at = items.indexOf(document.activeElement);
      e.preventDefault();
      items[(at + (e.shiftKey ? items.length - 1 : 1) + (at < 0 && e.shiftKey ? 1 : 0)) % items.length].focus();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      const at = openStack.indexOf(token);
      if (at >= 0) openStack.splice(at, 1);
      hidden.forEach((el) => { el.inert = false; el.removeAttribute('aria-hidden'); });
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [enabled, escape, trap, panel]);
}

