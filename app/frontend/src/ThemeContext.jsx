import { createContext, useContext, useState, useEffect } from 'react';
import { THEME_KEY as KEY, applyTheme } from './theme';

const ThemeContext = createContext();

// REQ-1536: storage can throw (blocked third-party storage in an embedded App, private windows). The theme still flips; only the saving is skipped.
const readSaved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const saveChoice = (value) => { try { localStorage.setItem(KEY, value); } catch { /* not saved: the next load follows the system scheme */ } };

export function ThemeProvider({ children }) {
  // FX-38b (REQ-453, W16 D36): a saved choice wins; with none, the page starts in the system's colour scheme.
  const [theme, setTheme] = useState(() => readSaved()
    || (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

  useEffect(() => {
    applyTheme(theme);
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
