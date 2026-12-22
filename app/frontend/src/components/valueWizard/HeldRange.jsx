import { useRef, useState } from 'react';

// REQ-450 (Amr: "change AFTER I leave it not while I move it"): while the pointer is held only the thumb moves; release commits the value. Keys commit at once.
export default function HeldRange({ value, onCommit, ...rest }) {
  const [drag, setDrag] = useState(null);
  const held = useRef(false);
  const dragged = useRef(null);
  const commit = useRef(onCommit);
  commit.current = onCommit;
  const release = () => {
    window.removeEventListener('pointerup', release, true); window.removeEventListener('pointercancel', release, true);
    held.current = false;
    const v = dragged.current; dragged.current = null; setDrag(null);
    if (v != null) commit.current(v);
  };
  const press = () => { held.current = true; window.addEventListener('pointerup', release, true); window.addEventListener('pointercancel', release, true); };
  const slide = (text) => { if (held.current) { dragged.current = text; setDrag(Number(text)); } else commit.current(text); };
  return <input type="range" {...rest} value={drag ?? value} onPointerDown={press} onChange={(e) => slide(e.target.value)} />;
}
