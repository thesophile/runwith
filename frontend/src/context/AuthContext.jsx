import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, ensureCsrfToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest('/api/auth/me/');
      setUser(data.authenticated ? data.user : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    ensureCsrfToken().catch(() => {});
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (username, password) => {
    const data = await apiRequest('/api/auth/login/', {
      method: 'POST',
      body: { username, password },
    });
    setUser(data.user);
    return data.user;
  }, []);

  const signup = useCallback(async (payload) => {
    const data = await apiRequest('/api/auth/signup/', {
      method: 'POST',
      body: payload,
    });
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await apiRequest('/api/auth/logout/', { method: 'POST' });
    setUser(null);
  }, []);

  const deleteAccount = useCallback(async () => {
    await apiRequest('/api/auth/delete-account/', { method: 'POST' });
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        loading,
        login,
        signup,
        logout,
        deleteAccount,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
