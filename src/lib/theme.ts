import type { ThemeChoice } from '../types';

/** In Automatic, the app is dark from 8 in the evening until 7 in the morning. */
export const DARK_FROM_HOUR = 20;
export const DARK_UNTIL_HOUR = 7;

// localStorage, not IndexedDB, because index.html reads it before first paint.
const KEY = 'mt-theme';

export function isDark(choice: ThemeChoice, systemDark: boolean, hour: number): boolean {
  if (choice !== 'auto') return choice === 'dark';
  return systemDark || hour >= DARK_FROM_HOUR || hour < DARK_UNTIL_HOUR;
}

export function isThemeChoice(value: unknown): value is ThemeChoice {
  return value === 'auto' || value === 'light' || value === 'dark';
}

export function readTheme(): ThemeChoice {
  try {
    const value = localStorage.getItem(KEY);
    return isThemeChoice(value) ? value : 'auto';
  } catch {
    return 'auto';
  }
}

export function storeTheme(choice: ThemeChoice) {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // The choice still applies until the app closes.
  }
}

export function applyTheme(choice: ThemeChoice) {
  const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  const dark = isDark(choice, systemDark, new Date().getHours());
  const root = document.documentElement;
  const next = dark ? 'dark' : 'light';
  if (root.dataset.theme && root.dataset.theme !== next) {
    root.classList.add('theme-fade');
    setTimeout(() => root.classList.remove('theme-fade'), 700);
  }
  root.dataset.theme = next;
  document
    .querySelector('meta[name=theme-color]')
    ?.setAttribute('content', dark ? '#1F1C18' : '#F7F4ED');
}
