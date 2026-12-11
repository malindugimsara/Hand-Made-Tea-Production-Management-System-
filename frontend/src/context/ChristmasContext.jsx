import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '@/services/api';

const CHRISTMAS_CACHE_KEY = 'ums_christmas_mode';
const SNOW_PREF_KEY = 'ums_snow_enabled';

const ChristmasContext = createContext({
  christmasMode: false,
  snowEnabled: true,
  isUpdatingTheme: false,
  toggleSnowfall: () => {},
  setChristmasModeGlobal: async () => {},
  refreshTheme: async () => {},
});

export function ChristmasProvider({ children }) {
  const [christmasMode, setChristmasMode] = useState(() => {
    try {
      return localStorage.getItem(CHRISTMAS_CACHE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [snowEnabled, setSnowEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem(SNOW_PREF_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [isUpdatingTheme, setIsUpdatingTheme] = useState(false);

  const refreshTheme = useCallback(async () => {
    try {
      const res = await api.get('/api/system-settings/theme', { skipAuth: true });
      if (!res.ok) return;
      const data = await res.json();
      const enabled = Boolean(data?.christmasMode);
      setChristmasMode(enabled);
      try {
        localStorage.setItem(CHRISTMAS_CACHE_KEY, String(enabled));
      } catch {
        // ignore storage errors
      }
    } catch {
      // keep cached fallback quietly if server unreachable
    }
  }, []);

  useEffect(() => {
    refreshTheme();

    const handleStorage = (e) => {
      if (e.key === CHRISTMAS_CACHE_KEY) {
        setChristmasMode(e.newValue === 'true');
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
      toast(next ? 'Snowfall enabled ❄️' : 'Snowfall paused', {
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
  }, []);

  const setChristmasModeGlobal = useCallback(async (enabled) => {
    const previous = christmasMode;
    setIsUpdatingTheme(true);
    setChristmasMode(enabled);

    try {
      const res = await api.put('/api/system-settings/christmas-mode', { enabled });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setChristmasMode(previous);
        toast.error(data.message || 'Failed to update Christmas Mode.');
        return false;
      }

      const confirmed = Boolean(data.christmasMode);
      setChristmasMode(confirmed);
      try {
        localStorage.setItem(CHRISTMAS_CACHE_KEY, String(confirmed));
      } catch {
        // ignore
      }

      toast.success(
        confirmed ? '🎄 Christmas Mode turned ON for all users!' : 'Christmas Mode turned OFF.',
        { id: 'xmas-mode-toggle' }
      );
      return true;
    } catch {
      setChristmasMode(previous);
      toast.error('Network error while updating Christmas Mode.');
      return false;
    } finally {
      setIsUpdatingTheme(false);
    }
  }, [christmasMode]);

  return (
    <ChristmasContext.Provider
      value={{
        christmasMode,
        snowEnabled,
        isUpdatingTheme,
        toggleSnowfall,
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
