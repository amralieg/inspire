// Pure: the App serves the build when its index page names the build's asset (e.g. index-XXXX.js); no hash given means nothing to compare.
export function checkServed(served, hash) {
  if (!hash) return [];
  return served.includes(hash) ? [] : [`served assets ${served.join(',') || 'none'} do not contain build ${hash}`];
}
