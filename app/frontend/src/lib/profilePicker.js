export const pickerLabel = (name, loaded, unchanged) => (loaded && !unchanged ? `${name} (changed)` : name);

export const restoredProfile = (p) => (p && p.profile_id && String(p.name ?? '').trim() ? p : null);
