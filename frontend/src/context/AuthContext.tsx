import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { getCurrentUser, login, logout, signup } from '@/api/client';
import {
  clearSession,
  getStoredUser,
  getToken,
  removeLegacyAuthData,
  saveSession,
  saveStoredUser,
  setUnauthorizedHandler,
} from '@/api/session';
import type { AuthUser, LoginRequest, SignupRequest } from '@/types/api';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  signIn: (payload: LoginRequest) => Promise<AuthUser>;
  signUp: (payload: SignupRequest) => Promise<AuthUser>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function initialUser(): AuthUser | null {
  return getToken() ? getStoredUser() : null;
}

/**
 * Must sit inside BrowserRouter and QueryClientProvider: on a 401 it clears the
 * cached queries (history is per user) and redirects to /signin.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const locationRef = useRef(location);
  locationRef.current = location;

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      queryClient.clear();
      const { pathname, search } = locationRef.current;
      if (pathname !== '/signin' && pathname !== '/signup') {
        navigate('/signin', {
          replace: true,
          state: { from: `${pathname}${search}`, reason: 'session_expired' },
        });
      }
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate, queryClient]);

  // On start-up: drop data from the old local-only auth, then confirm the
  // stored token is still valid. A 401 is handled by the handler above.
  useEffect(() => {
    removeLegacyAuthData();
    if (!getToken()) return;
    let cancelled = false;
    getCurrentUser()
      .then(({ user: fresh }) => {
        if (cancelled) return;
        saveStoredUser(fresh);
        setUser(fresh);
      })
      .catch(() => {
        // Network errors keep the cached session; 401 already cleared it.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const startSession = useCallback(
    (token: string, next: AuthUser) => {
      saveSession(token, next);
      queryClient.clear();
      setUser(next);
      return next;
    },
    [queryClient],
  );

  const signIn = useCallback(
    async (payload: LoginRequest) => {
      const res = await login(payload);
      return startSession(res.token, res.user);
    },
    [startSession],
  );

  const signUp = useCallback(
    async (payload: SignupRequest) => {
      const res = await signup(payload);
      return startSession(res.token, res.user);
    },
    [startSession],
  );

  const signOut = useCallback(async () => {
    try {
      await logout();
    } catch {
      // The local session is cleared even if the server call fails.
    }
    clearSession();
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: Boolean(user), signIn, signUp, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
