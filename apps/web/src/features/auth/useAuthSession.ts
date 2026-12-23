import { useState } from 'react';
import { ENABLE_WEB_AUTH_LANDING } from '../../config/appMode';

export interface AuthUser {
  name: string;
  email: string;
  provider: 'email' | 'google';
}

export type AuthView = 'landing' | 'login' | 'signup';

const AUTH_STORAGE_KEY = 'knault_auth_user';

function loadStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed && typeof parsed.email === 'string') {
      return parsed;
    }
  } catch {
    // ignore invalid storage
  }
  return null;
}

export function useAuthSession() {
  const [user, setUser] = useState<AuthUser | null>(() =>
    ENABLE_WEB_AUTH_LANDING ? loadStoredUser() : null,
  );
  const [view, setView] = useState<AuthView>('landing');

  const persistUser = (nextUser: AuthUser | null) => {
    setUser(nextUser);
    try {
      if (nextUser) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  const loginWithEmail = (email: string) => {
    const trimmed = email.trim();
    const fallbackName = trimmed.split('@')[0] || 'User';
    persistUser({
      name: fallbackName,
      email: trimmed,
      provider: 'email',
    });
  };

  const signupWithEmail = (name: string, email: string) => {
    const trimmedEmail = email.trim();
    const trimmedName = name.trim() || trimmedEmail.split('@')[0] || 'User';
    persistUser({
      name: trimmedName,
      email: trimmedEmail,
      provider: 'email',
    });
  };

  const loginWithGoogle = () => {
    persistUser({
      name: 'Google User',
      email: 'user@gmail.com',
      provider: 'google',
    });
  };

  const logout = () => {
    persistUser(null);
    setView('landing');
  };

  const isAuthenticated = !ENABLE_WEB_AUTH_LANDING || user !== null;

  return {
    user,
    view,
    setView,
    isAuthenticated,
    loginWithEmail,
    signupWithEmail,
    loginWithGoogle,
    logout,
  };
}
