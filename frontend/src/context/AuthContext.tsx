import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { authApi, getRefreshToken, setAuthTokens } from '../services/apiClient';
import type { AccountProfile } from '../types/api';

interface AuthContextValue {
  user: AccountProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  hasRole: (...roles: string[]) => boolean;
  login: (email: string, password: string) => Promise<AccountProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AccountProfile | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AccountProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const refreshUser = useCallback(async () => {
    setIsLoading(true);
    try {
      const me = await authApi.me();
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const tokens = await authApi.login(email, password);
      setAuthTokens(tokens);
      const me = await authApi.me();
      setUser(me);
      return me;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    const refresh = getRefreshToken();
    try {
      if (refresh) {
        await authApi.logout(refresh);
      }
    } catch {
      // Clear client session regardless
    } finally {
      setAuthTokens(null);
      setUser(null);
    }
  }, []);

  const hasRole = useCallback(
    (...roles: string[]) => {
      if (!user) return false;
      return roles.some((r) => user.roles.includes(r));
    },
    [user],
  );

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: Boolean(user), isLoading, hasRole, login, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
