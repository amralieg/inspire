export const DOC_THEMES = [{ id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }];
export const themeModeOf = (mode) => (DOC_THEMES.some((t) => t.id === mode) ? mode : 'light');
