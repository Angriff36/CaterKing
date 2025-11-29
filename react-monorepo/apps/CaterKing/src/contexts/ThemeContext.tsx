import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';

export type ThemeType = 'light' | 'dark' | 'auto' | 'kitchen_optimized';

interface ThemeContextValue {
  theme: ThemeType;
  effectiveTheme: 'light' | 'dark';
  setTheme: (theme: ThemeType) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
  initialTheme?: ThemeType;
  onThemeChange?: (theme: ThemeType) => void;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  initialTheme = 'auto',
  onThemeChange,
}) => {
  const [theme, setThemeState] = useState<ThemeType>(initialTheme);
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>('light');

  // Detect system theme preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };

    // Set initial system theme
    setSystemTheme(mediaQuery.matches ? 'dark' : 'light');

    // Listen for changes
    mediaQuery.addEventListener('change', handleChange);

    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Calculate effective theme based on user preference
  const effectiveTheme = React.useMemo(() => {
    switch (theme) {
      case 'light':
        return 'light';
      case 'dark':
        return 'dark';
      case 'kitchen_optimized':
        return 'dark'; // Kitchen optimized uses dark theme
      case 'auto':
      default:
        return systemTheme;
    }
  }, [theme, systemTheme]);

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;

    // Remove existing theme classes
    root.classList.remove('light', 'dark', 'kitchen-optimized');

    // Add current theme class
    if (theme === 'kitchen_optimized') {
      root.classList.add('kitchen-optimized', 'dark');
    } else {
      root.classList.add(effectiveTheme);
    }

    // Set CSS custom property for programmatic access
    root.style.setProperty('--current-theme', effectiveTheme);
    root.style.setProperty('--theme-mode', theme);

    // Store theme preference locally (backup)
    try {
      localStorage.setItem('prep-chef-theme', theme);
    } catch (e) {
      // Ignore localStorage errors
    }
  }, [theme, effectiveTheme]);

  // Set theme with persistence
  const setTheme = (newTheme: ThemeType) => {
    setThemeState(newTheme);
    onThemeChange?.(newTheme);
  };

  // Toggle between light/dark only
  const toggleTheme = () => {
    const newTheme = effectiveTheme === 'light' ? 'dark' : 'light';
    // Convert to explicitly set theme
    const themeToSet: ThemeType = newTheme === 'light' ? 'light' : 'dark';
    setTheme(themeToSet);
  };

  const contextValue: ThemeContextValue = {
    theme,
    effectiveTheme,
    setTheme,
    toggleTheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export { ThemeContext };
