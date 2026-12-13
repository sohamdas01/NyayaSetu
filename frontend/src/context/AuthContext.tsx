import React, { createContext, useContext, useState } from 'react';

export type UserRole = 'Advocate' | 'Law Student' | 'Legal Researcher';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organization?: string;
  createdAt: string;
}

interface StoredUser extends AuthUser {
  passwordHash: string;
}

export interface SignInPayload {
  email: string;
  password: string;
}

export interface SignUpPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  organization?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  signIn: (payload: SignInPayload) => Promise<AuthUser>;
  signUp: (payload: SignUpPayload) => Promise<AuthUser>;
  signInDemo: () => Promise<AuthUser>;
  signOut: () => void;
}

const USERS_KEY = 'nyayasetu_auth_users';
const SESSION_KEY = 'nyayasetu_auth_session';

const DEMO_USER: StoredUser = {
  id: 'usr_demo_advocate',
  name: 'Adv. Aarav Mehta',
  email: 'aarav.mehta@nyayasetu.in',
  role: 'Advocate',
  organization: 'Delhi High Court Bar',
  createdAt: '2026-12-01T09:00:00Z',
  passwordHash: 'demo1234',
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [DEMO_USER];
    const parsed = JSON.parse(raw) as StoredUser[];
    if (!parsed.some((u) => u.email === DEMO_USER.email)) {
      return [DEMO_USER, ...parsed];
    }
    return parsed;
  } catch {
    return [DEMO_USER];
  }
}

function writeUsers(users: StoredUser[]) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage issues
  }
}

function readSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function writeSession(user: AuthUser | null) {
  try {
    if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage issues
  }
}

const delay = (ms = 450) => new Promise((resolve) => setTimeout(resolve, ms));

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(readSession);

  const signIn = async ({ email, password }: SignInPayload): Promise<AuthUser> => {
    await delay();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      throw new Error('Please enter both your email address and password.');
    }

    const users = readUsers();
    const match = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!match || match.passwordHash !== password) {
      throw new Error('Invalid email or password. Try the demo account or create a new account.');
    }

    const { passwordHash: _pw, ...safeUser } = match;
    writeSession(safeUser);
    setUser(safeUser);
    return safeUser;
  };

  const signUp = async ({
    name,
    email,
    password,
    role,
    organization,
  }: SignUpPayload): Promise<AuthUser> => {
    await delay();
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      throw new Error('Please enter your full name (at least 2 characters).');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }

    const users = readUsers();
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }

    const newUser: StoredUser = {
      id: `usr_${Math.random().toString(16).slice(2, 10)}`,
      name: cleanName,
      email: cleanEmail,
      role,
      organization: organization?.trim() || undefined,
      createdAt: new Date().toISOString(),
      passwordHash: password,
    };

    writeUsers([newUser, ...users]);
    const { passwordHash: _pw, ...safeUser } = newUser;
    writeSession(safeUser);
    setUser(safeUser);
    return safeUser;
  };

  const signInDemo = async (): Promise<AuthUser> => {
    await delay(300);
    const { passwordHash: _pw, ...safeDemo } = DEMO_USER;
    writeSession(safeDemo);
    setUser(safeDemo);
    return safeDemo;
  };

  const signOut = () => {
    writeSession(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        signIn,
        signUp,
        signInDemo,
        signOut,
      }}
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
