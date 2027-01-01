const HOLD_MAX_MS = 10000;
let hold = null;

export function holdForOpenedRun() {
  if (!hold) {
    let release;
    const promise = new Promise((resolve) => { release = resolve; });
    const timer = setTimeout(() => release(), HOLD_MAX_MS);
    hold = { promise, release: () => { clearTimeout(timer); release(); if (hold && hold.promise === promise) hold = null; } };
  }
  return hold.release;
}

export function afterOpenedRun() {
  return hold ? hold.promise : Promise.resolve();
}
