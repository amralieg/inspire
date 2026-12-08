// REQ-594d: Databricks Marketplace listings that fit a value factor. Pure ranking and access state here; the route reads the workspace
// Marketplace consumer API. Inspire shows the provider and a link, never the listing's terms, and never installs (Request Access is a link).
const WORDS = (v) => String(v ?? '').toLowerCase().match(/[a-z0-9]{3,}/g) || [];
const MAX_LISTINGS = 3;

// Listings with a word overlap with the factor (id + label + series) and the listing (name + keywords), best first; none when nothing fits.
function listingsFor(factor, listings) {
  const want = new Set(WORDS(`${factor?.id ?? ''} ${factor?.label ?? ''} ${factor?.series ?? ''}`.replace(/_/g, ' ')));
  const score = (l) => [...new Set(WORDS(`${l.name} ${(l.keywords || []).join(' ')}`))].filter((w) => want.has(w)).length;
  return (listings || []).map((l) => ({ l, n: score(l) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).map((x) => x.l);
}

// installed (a catalog of that share exists) or request_access with the absolute listing page of the workspace Marketplace.
function accessOf(listing, installedCatalogs, host = '') {
  const hit = (installedCatalogs || []).find((c) => c.share && c.share === listing.share);
  return hit ? { state: 'installed', catalog: hit.name } : { state: 'request_access', url: `${String(host).replace(/\/+$/, '')}/marketplace/consumer/listings/${encodeURIComponent(listing.id)}` };
}

// The consumer API listing as { id, name, provider, keywords, share }.
function listingOf(raw, installations = []) {
  const s = raw?.summary || {};
  const inst = installations.find((i) => i.listing_id === raw?.id);
  return { id: String(raw?.id ?? ''), name: String(s.name ?? raw?.name ?? ''), provider: String(s.provider_name ?? s.provider ?? ''), keywords: [s.subtitle, ...(s.categories || [])].filter(Boolean).map(String), share: inst ? inst.share_name : '' };
}

const searchWords = (factor) => [...new Set(WORDS(`${factor?.id ?? ''} ${factor?.label ?? ''}`.replace(/_/g, ' ')))].slice(0, MAX_LISTINGS);

module.exports = { MAX_LISTINGS, listingsFor, accessOf, listingOf, searchWords };
