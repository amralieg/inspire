export function singleFlight(fn) {
  let running = null;
  return (...args) => {
    if (running) return running;
    running = Promise.resolve(fn(...args)).finally(() => { running = null; });
    return running;
  };
}
