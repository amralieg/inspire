import { useEffect, useRef } from 'react';

const FOCUSABLE = ':is(a[href], button, input, select, textarea, [tabindex]):not([disabled], [tabindex="-1"])';

// Where focus goes back to on close. A re-render (the 5 s poll) can replace the opener's node while the panel is open; then the
// same control is found again by its id or its data-* marker, so Escape never drops focus to the page body.
export function focusOpener(opener) {
  if (!(opener instanceof HTMLElement)) return;
  let target = opener.isConnected ? opener : null;
  if (!target && opener.id) target = document.getElementById(opener.id);
  if (!target) {
    const marks = opener.getAttributeNames().filter((n) => n.startsWith('data-')).map((n) => `[${n}="${CSS.escape(opener.getAttribute(n))}"]`).join('');
    if (marks) target = document.querySelector(`${opener.localName}${marks}`);
  }
  target?.focus({ preventScroll: true });
}

// Modal dialogs open over one another. Only the one on top reacts to Escape and to Tab, so one Escape closes one dialog.
const openStack = [];

// Shared modal behaviour: Escape closes, focus moves in on open and returns to the opener on close, and Tab stays inside the
// panel while it is open and on top. `enabled` turns the whole behaviour off (for non-modal drawers); `escape` and `trap` split it.
export function useModal(panel, onClose, { enabled = true, escape = true, trap = true, hide = true } = {}) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => {
    if (!enabled) return undefined;
    const token = {};
    openStack.push(token);
    const opener = document.activeElement;
    // The page behind the outermost modal is inert and hidden from assistive tech (a drawer passes hide:false, a modal opened over another modal
    // finds the page already hidden and its own aria-modal covers the rest); each modal undoes only what it set.
    const hidden = !hide || openStack.length > 1 ? [] : [...document.body.children].filter((el) => !el.contains(panel.current) && !el.inert && el.getAttribute('aria-hidden') !== 'true');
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
      const items = [...panel.current.querySelectorAll(FOCUSABLE)];
      if (!items.length) { e.preventDefault(); panel.current.focus(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const outside = !panel.current.contains(active);
      if (e.shiftKey && (active === first || outside)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (active === last || outside)) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      const at = openStack.indexOf(token);
      if (at >= 0) openStack.splice(at, 1);
      hidden.forEach((el) => { el.inert = false; el.removeAttribute('aria-hidden'); });
      focusOpener(opener);
    };
  }, [enabled, escape, trap, hide, panel]);
}

