export function openInNewTab(url, open = (...a) => window.open(...a)) {
  const tab = open(url, '_blank');
  if (!tab) return false;
  try { tab.opener = null; } catch { /* the page keeps its opener link: it still opens */ }
  return true;
}
