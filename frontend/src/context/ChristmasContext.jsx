import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '@/services/api';

const THEME_CACHE_KEY = 'ums_seasonal_theme';
const LEGACY_CHRISTMAS_CACHE_KEY = 'ums_christmas_mode';
const SNOW_PREF_KEY = 'ums_snow_enabled';
const VALID_THEMES = ['normal', 'christmas', 'new_year_2027'];

const readInitialTheme = () => {
  try {
    const cached = localStorage.getItem(THEME_CACHE_KEY);
    if (cached && VALID_THEMES.includes(cached)) return cached;
    if (localStorage.getItem(LEGACY_CHRISTMAS_CACHE_KEY) === 'true') return 'christmas';
  } catch {
    // ignore storage errors
  }
  return 'normal';
};

const ChristmasContext = createContext({
  seasonalTheme: 'normal',
  christmasMode: false,
  newYearMode: false,
  isSeasonalActive: false,
  snowEnabled: true,
  isUpdatingTheme: false,
  toggleSnowfall: () => {},
  setSeasonalThemeGlobal: async () => {},
  setChristmasModeGlobal: async () => {},
  refreshTheme: async () => {},
});

export function ChristmasProvider({ children }) {
  const [seasonalTheme, setSeasonalTheme] = useState(readInitialTheme);

  const [snowEnabled, setSnowEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem(SNOW_PREF_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [isUpdatingTheme, setIsUpdatingTheme] = useState(false);

  const syncLocalCache = (theme) => {
    try {
      localStorage.setItem(THEME_CACHE_KEY, theme);
      localStorage.setItem(LEGACY_CHRISTMAS_CACHE_KEY, String(theme === 'christmas'));
    } catch {
      // ignore storage errors
    }
  };

  const refreshTheme = useCallback(async () => {
    try {
      const res = await api.get('/api/system-settings/theme', { skipAuth: true });
      if (!res.ok) return;
      const data = await res.json();
      const resolved = VALID_THEMES.includes(data?.seasonalTheme)
        ? data.seasonalTheme
        : data?.christmasMode
        ? 'christmas'
        : 'normal';
      setSeasonalTheme(resolved);
      syncLocalCache(resolved);
    } catch {
      // keep cached fallback quietly if server unreachable
    }
  }, []);

  useEffect(() => {
    refreshTheme();

    const handleStorage = (e) => {
      if (e.key === THEME_CACHE_KEY && VALID_THEMES.includes(e.newValue)) {
        setSeasonalTheme(e.newValue);
      } else if (e.key === LEGACY_CHRISTMAS_CACHE_KEY && !localStorage.getItem(THEME_CACHE_KEY)) {
        setSeasonalTheme(e.newValue === 'true' ? 'christmas' : 'normal');
      } else if (e.key === SNOW_PREF_KEY) {
        setSnowEnabled(e.newValue !== 'false');
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [refreshTheme]);

  const toggleSnowfall = useCallback(() => {
    setSnowEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SNOW_PREF_KEY, String(next));
      } catch {
        // ignore
      }
      const isNewYear = seasonalTheme === 'new_year_2027';
      const label = isNewYear
        ? next
          ? 'Golden sparkles enabled ✨'
          : 'Sparkles paused'
        : next
        ? 'Snowfall enabled ❄️'
        : 'Snowfall paused';

      toast(label, {
        id: 'xmas-snow-toggle',
        duration: 1800,
        style: {
          background: '#14532D',
          color: '#FEF9C3',
          fontWeight: 600,
          fontSize: '13px',
        },
      });
      return next;
    });
  }, [seasonalTheme]);

  const setSeasonalThemeGlobal = useCallback(
    async (nextTheme) => {
      if (!VALID_THEMES.includes(nextTheme)) return false;
      const previous = seasonalTheme;
      setIsUpdatingTheme(true);
      setSeasonalTheme(nextTheme);

      try {
        let res = await api.put('/api/system-settings/seasonal-theme', { theme: nextTheme });
        let data = await res.json().catch(() => ({}));

        // Fallback to legacy endpoint for normal/christmas if backend hasn't redeployed yet
        if (res.status === 404 && (nextTheme === 'normal' || nextTheme === 'christmas')) {
          res = await api.put('/api/system-settings/christmas-mode', {
            enabled: nextTheme === 'christmas',
          });
          data = await res.json().catch(() => ({}));
        }

        if (!res.ok) {
          setSeasonalTheme(previous);
          toast.error(
            res.status === 404
              ? 'Backend server redeploy/restart required for New Year 2027 theme.'
              : data.message || 'Failed to update seasonal theme.'
          );
          return false;
        }

        const confirmed = VALID_THEMES.includes(data.seasonalTheme)
          ? data.seasonalTheme
          : typeof data.christmasMode === 'boolean'
          ? data.christmasMode
            ? 'christmas'
            : 'normal'
          : nextTheme;
        setSeasonalTheme(confirmed);
        syncLocalCache(confirmed);

        const toastMsg =
          confirmed === 'new_year_2027'
            ? '🎉 New Year 2027 Mode activated for all users!'
            : confirmed === 'christmas'
            ? '🎄 Christmas Mode turned ON for all users!'
            : 'Normal Mode restored for all users.';
        toast.success(toastMsg, { id: 'seasonal-theme-toggle' });
        return true;
      } catch {
        setSeasonalTheme(previous);
        toast.error('Network error while updating seasonal theme.');
        return false;
      } finally {
        setIsUpdatingTheme(false);
      }
    },
    [seasonalTheme]
  );

  const setChristmasModeGlobal = useCallback(
    async (enabled) => setSeasonalThemeGlobal(enabled ? 'christmas' : 'normal'),
    [setSeasonalThemeGlobal]
  );

  const christmasMode = seasonalTheme === 'christmas';
  const newYearMode = seasonalTheme === 'new_year_2027';
  const isSeasonalActive = seasonalTheme !== 'normal';

  return (
    <ChristmasContext.Provider
      value={{
        seasonalTheme,
        christmasMode,
        newYearMode,
        isSeasonalActive,
        snowEnabled,
        isUpdatingTheme,
        toggleSnowfall,
        setSeasonalThemeGlobal,
        setChristmasModeGlobal,
        refreshTheme,
      }}
    >
      {children}
    </ChristmasContext.Provider>
  );
}

export function useChristmas() {
  return useContext(ChristmasContext);
}
