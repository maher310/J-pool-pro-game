import {createClient, type Session, type SupabaseClient} from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

function validateSupabaseProjectUrl(url: string): {valid: boolean; reason: 'missing' | 'generic_root' | 'invalid' | null} {
  if (!url) return {valid: false, reason: 'missing'};
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return {valid: false, reason: 'invalid'};
    const host = parsed.hostname.toLowerCase();
    // Catch generic homepage URL ("https://supabase.co") which lacks the unique project ref subdomain
    if (host === 'supabase.co' || host === 'www.supabase.co') {
      return {valid: false, reason: 'generic_root'};
    }
    if (!host.endsWith('.supabase.co') && !host.includes('.')) {
      return {valid: false, reason: 'invalid'};
    }
    return {valid: true, reason: null};
  } catch {
    return {valid: false, reason: 'invalid'};
  }
}

const urlCheck = validateSupabaseProjectUrl(rawUrl);

import {safeLocalStorage} from '../utils/safeStorage';

export const supabaseConfigStatus = {
  isConfigured: urlCheck.valid && rawAnonKey.length > 10,
  urlIssue: urlCheck.reason,
  keyMissing: rawAnonKey.length <= 10,
};

let clientInstance: SupabaseClient | null = null;
if (supabaseConfigStatus.isConfigured) {
  try {
    clientInstance = createClient(rawUrl, rawAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        storage: {
          getItem: (key: string) => safeLocalStorage.getItem(key),
          setItem: (key: string, value: string) => safeLocalStorage.setItem(key, value),
          removeItem: (key: string) => safeLocalStorage.removeItem(key),
        },
      },
    });
  } catch {
    clientInstance = null;
  }
}

export const supabase: SupabaseClient | null = clientInstance;

// Hold active access token in JS memory for attaching Authorization: Bearer headers
let currentAccessToken: string | null = null;

export function setAuthAccessToken(session: Session | null): void {
  currentAccessToken = session?.access_token ?? null;
}

export function getAuthAccessToken(): string | null {
  return currentAccessToken;
}

type AuthRequiredHandler = () => void;
type CreditsSyncHandler = (payload: {
  credits?: number;
  guestRemaining?: number;
}) => void;

let authRequiredHandler: AuthRequiredHandler | null = null;
let creditsSyncHandler: CreditsSyncHandler | null = null;

export function registerApiAuthHandlers(handlers: {
  onAuthRequired: AuthRequiredHandler;
  onCreditsSync: CreditsSyncHandler;
}): () => void {
  authRequiredHandler = handlers.onAuthRequired;
  creditsSyncHandler = handlers.onCreditsSync;
  return () => {
    if (authRequiredHandler === handlers.onAuthRequired) authRequiredHandler = null;
    if (creditsSyncHandler === handlers.onCreditsSync) creditsSyncHandler = null;
  };
}

/**
 * Authenticated fetch wrapper for all JuzoorPlay /api/* endpoints.
 * - Attaches Authorization: Bearer <access_token> when signed in via Supabase.
 * - Reads authoritative server credit headers (X-Juzoor-Credits / X-Juzoor-Guest-Remaining).
 * - Opens the Sign In / Sign Up modal automatically when the server enforces 401 AUTH_REQUIRED.
 */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (currentAccessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${currentAccessToken}`);
  }

  const response = await fetch(input, {
    ...init,
    headers,
  });

  const creditsHeader = response.headers.get('X-Juzoor-Credits');
  const guestHeader = response.headers.get('X-Juzoor-Guest-Remaining');
  if (creditsSyncHandler && (creditsHeader !== null || guestHeader !== null)) {
    const payload: {credits?: number; guestRemaining?: number} = {};
    if (creditsHeader !== null) {
      const parsed = Number(creditsHeader);
      if (Number.isFinite(parsed) && parsed >= 0) payload.credits = Math.floor(parsed);
    }
    if (guestHeader !== null) {
      const parsed = Number(guestHeader);
      if (Number.isFinite(parsed) && parsed >= 0) payload.guestRemaining = Math.floor(parsed);
    }
    creditsSyncHandler(payload);
  }

  if (response.status === 401 && authRequiredHandler) {
    authRequiredHandler();
  }

  return response;
}
