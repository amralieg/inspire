import { Archive, ListChecks } from 'lucide-react';
import { favoriteKeyOf, trackingIdOf } from './useCaseFields.js';

export const ARCHIVE_STORAGE_KEY = 'inspire_archived_use_cases_v1';
export const ARCHIVE_VIEWS = [
  { id: 'active', label: 'Active', icon: ListChecks },
  { id: 'archived', label: 'Archived', icon: Archive },
];

export function archiveKeyOf(sessionId, uc) {
  const sid = String(sessionId ?? '').trim();
  const id = trackingIdOf(uc) || favoriteKeyOf(uc);
  return sid && id ? `${sid}|${id}` : '';
}

export function loadArchiveMap(storage = globalThis.localStorage) {
  try {
    const parsed = JSON.parse(storage.getItem(ARCHIVE_STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function toggledArchive(map, key, storage = globalThis.localStorage) {
  if (!key) return map;
  const next = { ...map };
  if (next[key]) delete next[key];
  else next[key] = true;
  try {
    storage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(next));
  } catch { /* quota / private mode */ }
  return next;
}

export function archiveMapOf(sessionId, ids) {
  const sid = String(sessionId ?? '').trim();
  if (!sid || !Array.isArray(ids)) return {};
  return Object.fromEntries(ids.map((id) => String(id ?? '').trim()).filter(Boolean).map((id) => [`${sid}|${id}`, true]));
}

export function inArchiveView(view, archived) {
  return view === 'archived' ? Boolean(archived) : !archived;
}
