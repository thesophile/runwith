import { createContext, useContext, useState } from 'react';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [editorTheme, setEditorTheme] = useState('monokai');

  const toggleEditorTheme = () => {
    setEditorTheme((prev) => (prev === 'monokai' ? 'eclipse' : 'monokai'));
  };

  return (
    <ThemeContext.Provider value={{ editorTheme, setEditorTheme, toggleEditorTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
