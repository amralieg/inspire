export const THEME_KEY = 'inspire_theme';
export const THEME_DARK_CLASS = 'dark';
export const ROUTE_ENTER = 'route-enter';
export const ROUTE_EXIT = 'route-exit';

export const applyTheme = (theme, root = document.documentElement) => {
  root.classList.toggle(THEME_DARK_CLASS, theme === 'dark');
  root.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
};
