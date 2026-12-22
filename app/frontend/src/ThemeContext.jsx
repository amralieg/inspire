import { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();
const KEY = 'inspire_theme';

// REQ-1536: storage can throw (blocked third-party storage in an embedded App, private windows). The theme still flips; only the saving is skipped.
const readSaved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const saveChoice = (value) => { try { localStorage.setItem(KEY, value); } catch { /* not saved: the next load follows the system scheme */ } };

export function ThemeProvider({ children }) {
  // FX-38b (REQ-453, W16 D36): a saved choice wins; with none, the page starts in the system's colour scheme.
  const [theme, setTheme] = useState(() => readSaved()
    || (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Only a click is a choice worth saving; the system default is read again on the next load.
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    saveChoice(next);
    setTheme(next);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
