import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { UserProfile } from '@shared/types/api';
import { api, getStoredToken, setStoredToken } from './api';
import { queryKeys } from './queryKeys';

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getStoredToken()));

  const refreshUser = async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const profile = await api.me();
      setUser(profile);
    } catch {
      setStoredToken(null);
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void refreshUser();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.login({ email, password });
    setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    await queryClient.invalidateQueries({ queryKey: queryKeys.authMe });
  };

  const signup = async (email: string, password: string, fullName: string) => {
    const res = await api.signup({ email, password, fullName });
    setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    await queryClient.invalidateQueries({ queryKey: queryKeys.authMe });
  };

  const logout = () => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    queryClient.clear();
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
