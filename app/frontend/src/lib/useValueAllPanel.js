import { useCallback, useEffect, useRef, useState } from 'react';

export function useValueAllPanel(initiallyOpen = false) {
  const [showValue, setShowValue] = useState(initiallyOpen);
  const valueBtnRef = useRef(null);
  const closeValue = useCallback(() => { setShowValue(false); valueBtnRef.current?.focus(); }, []);
  useEffect(() => {
    if (!showValue) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') closeValue(); };
    const onClick = (e) => {
      if (e.target.closest?.('[data-value-all-panel]') || valueBtnRef.current?.contains(e.target)) return;
      setShowValue(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick); };
  }, [showValue, closeValue]);
  const toggleValue = useCallback(() => setShowValue((on) => !on), []);
  return { showValue, valueBtnRef, closeValue, toggleValue };
}
