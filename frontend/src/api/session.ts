import type { AuthUser } from '@/types/api';

/**
 * Browser-side auth session: the bearer token and a cached copy of the user.
 * Kept free of React so the axios client can read it on every request.
 */

const TOKEN_KEY = 'nyayasetu_auth_token';
const USER_KEY = 'nyayasetu_auth_user';

// Keys written by the old local-only auth (it stored plain-text passwords) and
// by the old shared mock history. Removed on start-up.
const LEGACY_KEYS = ['nyayasetu_auth_users', 'nyayasetu_auth_session', 'nyayasetu_mock_history'];

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: AuthUser): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Storage may be unavailable (private mode); the session then lasts for this tab only.
  }
}

export function saveStoredUser(user: AuthUser): void {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage issues
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage issues
  }
}

export function removeLegacyAuthData(): void {
  try {
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage issues
  }
}

let unauthorizedHandler: (() => void) | null = null;

/** Registered by AuthProvider: called when any API request returns 401. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function notifyUnauthorized(): void {
  unauthorizedHandler?.();
}
