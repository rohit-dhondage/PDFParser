import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  clearSession,
  getStoredUser,
  getToken,
  login as apiLogin,
  logout as apiLogout,
  register as apiRegister,
  setSession,
  setUnauthorizedHandler,
} from '../api/index.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getToken());
  const [user, setUser] = useState(() => getStoredUser());
  const [authLoading, setAuthLoading] = useState(false);

  // Sync context state when the HTTP client detects HTTP 401.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const login = useCallback(async ({ email, password }) => {
    setAuthLoading(true);
    try {
      const response = await apiLogin({ email, password });
      setSession(response.token, response.user);
      setToken(response.token);
      setUser(response.user);
      return response;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    setAuthLoading(true);
    try {
      const response = await apiRegister({ name, email, password });
      setSession(response.token, response.user);
      setToken(response.token);
      setUser(response.user);
      return response;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } finally {
      clearSession();
      setToken(null);
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      authLoading,
      login,
      register,
      logout,
    }),
    [user, token, authLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
