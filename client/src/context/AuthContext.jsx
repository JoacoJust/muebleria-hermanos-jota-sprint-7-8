import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../services/api";

const AuthContext = createContext(null);
const TOKEN_STORAGE_KEY = "jota_token";

function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(getStoredToken);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const payload = await apiRequest("/api/auth/me");
        if (active) {
          setUser(payload.data.user);
        }
      } catch (error) {
        if (error.status === 401) {
          window.localStorage.removeItem(TOKEN_STORAGE_KEY);
          if (active) {
            setToken(null);
            setUser(null);
          }
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, [token]);

  const authenticate = useCallback(async (endpoint, credentials) => {
    const payload = await apiRequest(`/api/auth/${endpoint}`, {
      method: "POST",
      body: credentials,
    });
    const nextToken = payload.data.token;
    window.localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(payload.data.user);
    return payload.data.user;
  }, []);

  const login = useCallback((credentials) => authenticate("login", credentials), [authenticate]);
  const register = useCallback(
    (credentials) => authenticate("register", credentials),
    [authenticate],
  );
  const logout = useCallback(() => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, token, loading, login, register, logout }),
    [user, token, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro de AuthProvider");
  }
  return context;
}
