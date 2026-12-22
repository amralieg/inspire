export function createSlide(commit, onDrag = () => {}, target = globalThis.window) {
  let held = false;
  let pending = null;
  const release = () => {
    target.removeEventListener('pointerup', release, true);
    target.removeEventListener('pointercancel', release, true);
    held = false;
    const v = pending;
    pending = null;
    onDrag(null);
    if (v !== null) commit(v);
  };
  return {
    press() {
      held = true;
      target.addEventListener('pointerup', release, true);
      target.addEventListener('pointercancel', release, true);
    },
    move(v) {
      if (held) { pending = v; onDrag(v); } else commit(v);
    },
  };
}
