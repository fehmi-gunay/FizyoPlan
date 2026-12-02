import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError, tokenStore, UNAUTHORIZED_EVENT } from '../api/client';
import type { AuthResponse, User } from '../types/api';
import { AuthContext, type AuthValue, type Status } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>(() => (tokenStore.get() ? 'loading' : 'anonymous'));

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStatus('anonymous');
    queryClient.clear(); // no other user's data stays in the cache
  }, [queryClient]);

  // On page reload, restore the session from the stored token
  useEffect(() => {
    if (!tokenStore.get()) return;
    api<{ user: User }>('/auth/me')
      .then(({ user }) => {
        setUser(user);
        setStatus('authenticated');
      })
      .catch((err) => {
        // The session ends only on 401 (client fires UNAUTHORIZED_EVENT). If the server is briefly
        // unreachable the token is kept; the user sees the login screen and the session returns on reload.
        if (err instanceof ApiError && err.status === 401) logout();
        else setStatus('anonymous');
      });
  }, [logout]);

  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout);
  }, [logout]);

  const handleAuth = useCallback((res: AuthResponse) => {
    tokenStore.set(res.token);
    setUser(res.user);
    setStatus('authenticated');
    return res.user;
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      user,
      status,
      login: (email, password) => api<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } }).then(handleAuth),
      register: (email, password) =>
        api<AuthResponse>('/auth/register', { method: 'POST', body: { email, password } }).then(handleAuth),
      logout,
    }),
    [user, status, handleAuth, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
