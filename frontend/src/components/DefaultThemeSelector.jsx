import React, { useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import toast from 'react-hot-toast';
import { DropdownMenuSeparator } from '@/components/ui/dropdown-menu';

export const DEFAULT_THEME_KEY = 'ums_default_theme';

const PRESERVED_KEYS_ON_LOGOUT = [
  DEFAULT_THEME_KEY,
  'ums_seasonal_theme',
  'ums_christmas_mode',
  'ums_snow_enabled',
];

/** Read the saved default login theme ('light' | 'dark' | null). */
export function getDefaultLoginTheme() {
  try {
    const val = localStorage.getItem(DEFAULT_THEME_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

/** Resolve whether dark mode should be active on dashboard load. */
export function resolveInitialDarkMode() {
  try {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') return true;
    if (savedTheme === 'light') return false;

    const defaultTheme = getDefaultLoginTheme();
    if (defaultTheme === 'dark') return true;
    if (defaultTheme === 'light') return false;

    return Boolean(
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
    );
  } catch {
    return false;
  }
}

/** Persist and immediately apply the chosen default login theme ('light' | 'dark'). */
export function setDefaultLoginTheme(mode) {
  if (mode !== 'light' && mode !== 'dark') return;
  try {
    localStorage.setItem(DEFAULT_THEME_KEY, mode);
    localStorage.setItem('theme', mode);
  } catch {
    // ignore storage errors
  }
  const root = window.document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

/** Sync active session theme to the saved default theme when logging in. */
export function applyPreferredThemeOnLogin() {
  const defaultTheme = getDefaultLoginTheme();
  if (defaultTheme === 'light' || defaultTheme === 'dark') {
    try {
      localStorage.setItem('theme', defaultTheme);
    } catch {
      // ignore storage errors
    }
  }
}

/** Clear auth/session data on logout while keeping user theme & seasonal preferences. */
export function clearAuthPreservingPrefs() {
  const snapshot = {};
  try {
    PRESERVED_KEYS_ON_LOGOUT.forEach((key) => {
      const val = localStorage.getItem(key);
      if (val !== null) snapshot[key] = val;
    });
    localStorage.clear();
    Object.entries(snapshot).forEach(([key, val]) => {
      localStorage.setItem(key, val);
    });
  } catch {
    // ignore storage errors
  }
  // Keep login page in its crisp light design
  window.document.documentElement.classList.remove('dark');
}

/**
 * Reusable Default Theme selector placed directly above the "Log out" button
 * inside every section's user profile dropdown menu.
 */
export default function DefaultThemeSelector({ onThemeApplied }) {
  const [defaultTheme, setDefaultTheme] = useState(() => {
    const saved = getDefaultLoginTheme();
    if (saved) return saved;
    return resolveInitialDarkMode() ? 'dark' : 'light';
  });

  const handleSelect = (mode) => {
    setDefaultTheme(mode);
    setDefaultLoginTheme(mode);
    if (typeof onThemeApplied === 'function') {
      onThemeApplied(mode === 'dark');
    }
    toast.success(
      mode === 'dark'
        ? 'Default login theme set to Dark Mode'
        : 'Default login theme set to Light Mode',
      { id: 'default-theme-pref', duration: 2000 }
    );
  };

  return (
    <>
      <div className="px-2 py-2">
        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-zinc-500 mb-1.5">
          Default On Login
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => handleSelect('light')}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              defaultTheme === 'light'
                ? 'bg-[#FEFCE8] text-[#14532D] border-[#EAB308] shadow-xs dark:bg-emerald-950/60 dark:text-[#FEF08A] dark:border-[#EAB308]/80'
                : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border-gray-200 dark:bg-zinc-800/70 dark:hover:bg-zinc-800 dark:text-gray-300 dark:border-zinc-700'
            }`}
          >
            <Sun size={13} className={defaultTheme === 'light' ? 'text-[#CA8A04]' : ''} />
            Light
          </button>

          <button
            type="button"
            onClick={() => handleSelect('dark')}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              defaultTheme === 'dark'
                ? 'bg-[#14532D] text-[#FEF08A] border-[#1B6A31] shadow-xs dark:bg-emerald-900 dark:text-[#FACC15] dark:border-emerald-700'
                : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border-gray-200 dark:bg-zinc-800/70 dark:hover:bg-zinc-800 dark:text-gray-300 dark:border-zinc-700'
            }`}
          >
            <Moon size={13} className={defaultTheme === 'dark' ? 'text-[#FACC15]' : ''} />
            Dark
          </button>
        </div>
      </div>
      <DropdownMenuSeparator className="bg-gray-100 dark:bg-zinc-800 my-1" />
    </>
  );
}
