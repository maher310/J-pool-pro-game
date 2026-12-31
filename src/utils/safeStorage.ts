/**
 * Safe Storage Utility
 *
 * Provides safe access to localStorage and sessionStorage with in-memory fallbacks.
 * In sandboxed iframes or cross-origin embeds (such as GameMonetize, Poki, CrazyGames),
 * third-party storage access can throw DOMException / SecurityError.
 * Every read and write is safely wrapped in try-catch to prevent application crashes.
 */

const memoryLocalStorage = new Map<string, string>();
const memorySessionStorage = new Map<string, string>();

export const safeLocalStorage = {
  getItem(key: string): string | null {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const val = window.localStorage.getItem(key);
        if (val !== null) return val;
      }
    } catch {
      // Storage access blocked inside iframe
    }
    return memoryLocalStorage.get(key) ?? null;
  },

  setItem(key: string, value: string): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
        return;
      }
    } catch {
      // Storage access blocked inside iframe
    }
    memoryLocalStorage.set(key, value);
  },

  removeItem(key: string): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Storage access blocked inside iframe
    }
    memoryLocalStorage.delete(key);
  },

  clear(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.clear();
      }
    } catch {
      // Storage access blocked inside iframe
    }
    memoryLocalStorage.clear();
  },
};

export const safeSessionStorage = {
  getItem(key: string): string | null {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        const val = window.sessionStorage.getItem(key);
        if (val !== null) return val;
      }
    } catch {
      // Storage access blocked inside iframe
    }
    return memorySessionStorage.get(key) ?? null;
  },

  setItem(key: string, value: string): void {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem(key, value);
        return;
      }
    } catch {
      // Storage access blocked inside iframe
    }
    memorySessionStorage.set(key, value);
  },

  removeItem(key: string): void {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem(key);
      }
    } catch {
      // Storage access blocked inside iframe
    }
    memorySessionStorage.delete(key);
  },

  clear(): void {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.clear();
      }
    } catch {
      // Storage access blocked inside iframe
    }
    memorySessionStorage.clear();
  },
};
