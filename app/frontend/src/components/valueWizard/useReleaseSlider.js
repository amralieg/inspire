import { useRef, useState } from 'react';

export function useReleaseSlider(commit) {
  const [drag, setDrag] = useState(null);
  const held = useRef(false);
  const dragged = useRef(null);
  const commitRef = useRef(commit);
  commitRef.current = commit;
  const release = useRef(() => {
    window.removeEventListener('pointerup', release.current, true); window.removeEventListener('pointercancel', release.current, true);
    held.current = false;
    const v = dragged.current; dragged.current = null; setDrag(null);
    if (v != null) commitRef.current(String(v));
  });
  const press = () => { held.current = true; window.addEventListener('pointerup', release.current, true); window.addEventListener('pointercancel', release.current, true); };
  const slide = (text) => { if (held.current) { dragged.current = text; setDrag(Number(text)); } else commitRef.current(text); };
  return { drag, press, slide };
}
