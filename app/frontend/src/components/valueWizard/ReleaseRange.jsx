import { useRef, useState } from 'react';
import { createSlide } from '../../lib/slideRelease.js';

export function ReleaseRange({ value, onCommit, ...rest }) {
  const [drag, setDrag] = useState(null);
  const latest = useRef(onCommit);
  latest.current = onCommit;
  const slide = useRef(null);
  if (!slide.current) slide.current = createSlide((v) => latest.current(v), setDrag);
  return <input type="range" {...rest} value={drag ?? value} onPointerDown={() => slide.current.press()} onChange={(e) => slide.current.move(Number(e.target.value))} />;
}
