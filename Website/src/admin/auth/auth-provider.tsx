import type { ApiUser, LoginPayload } from 'src/admin/services/user-service';

import { useMemo, useState, useEffect, useCallback, createContext } from 'react';

import { onUnauthorized } from 'src/admin/lib/api-client';
import { userService } from 'src/admin/services/user-service';
import { getToken, setToken } from 'src/admin/lib/token-storage';

// ----------------------------------------------------------------------

export type AuthContextValue = {
  user: ApiUser | null;
  loading: boolean;
  authenticated: boolean;
  isAdmin: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => void;
};

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ----------------------------------------------------------------------

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  // Restore the session from a stored token.
  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    userService
      .me()
      .then(setUser)
      .catch(logout)
      .finally(() => setLoading(false));
  }, [logout]);

  // Any 401 from an authenticated request (expired token, disabled account) signs out.
  useEffect(() => {
    onUnauthorized(logout);
    return () => onUnauthorized(null);
  }, [logout]);

  const login = useCallback(async (payload: LoginPayload) => {
    const res = await userService.login(payload);
    setToken(res.token);
    setUser(res.user);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      authenticated: !!user,
      isAdmin: user?.role === 'admin',
      login,
      logout,
    }),
    [user, loading, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
