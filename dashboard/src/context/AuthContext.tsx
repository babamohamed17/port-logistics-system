import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { AuthUser } from '../api/auth';
import {
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  login as apiLogin,
  register as apiRegister,
  setStoredAuth,
} from '../api/auth';

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, role?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());

  const login = useCallback(async (username: string, password: string) => {
    const res = await apiLogin(username, password);
    if (!res.token) {
      throw new Error('Login failed');
    }
    setStoredAuth(res.token, { username: res.username, role: res.role, operationsClientId: res.operationsClientId });
    setToken(res.token);
    setUser({ username: res.username, role: res.role, operationsClientId: res.operationsClientId });
  }, []);

  const register = useCallback(async (username: string, password: string, role?: string) => {
    const res = await apiRegister(username, password, role);
    if (res.pendingApproval) {
      throw new Error('Account pending approval');
    }
    if (!res.token) {
      throw new Error('Account pending approval');
    }
    setStoredAuth(res.token, { username: res.username, role: res.role, operationsClientId: res.operationsClientId });
    setToken(res.token);
    setUser({ username: res.username, role: res.role, operationsClientId: res.operationsClientId });
  }, []);

  const logout = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const onLogout = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      isAuthenticated: !!token,
      login,
      register,
      logout,
    }),
    [token, user, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
