import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  authApi,
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
  setUnauthorizedHandler,
} from "../api";
import { AuthContext } from "./authContextDef";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  const resetAuth = useCallback(() => {
    clearStoredTokens();
    setUser(null);
    setCurrentSessionId(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(resetAuth);
    return () => setUnauthorizedHandler(null);
  }, [resetAuth]);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const { accessToken, refreshToken } = getStoredTokens();
      if (!accessToken && !refreshToken) {
        if (active) setIsBootstrapping(false);
        return;
      }

      try {
        const res = await authApi.me();
        if (active) {
          setUser(res.user);
          setCurrentSessionId(res.currentSessionId || null);
        }
      } catch {
        if (active) {
          resetAuth();
        }
      } finally {
        if (active) {
          setIsBootstrapping(false);
        }
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, [resetAuth]);

  const login = useCallback(async ({ email, password }) => {
    const res = await authApi.login({ email, password });
    setStoredTokens({
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
    });
    setUser(res.user);
    setCurrentSessionId(res.currentSessionId || null);
    return res;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    const res = await authApi.register({ name, email, password });
    setStoredTokens({
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
    });
    setUser(res.user);
    setCurrentSessionId(res.currentSessionId || null);
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear client tokens even if server session was already revoked
    } finally {
      resetAuth();
    }
  }, [resetAuth]);

  const value = useMemo(
    () => ({
      user,
      currentSessionId,
      isAuthenticated: Boolean(user),
      isBootstrapping,
      login,
      register,
      logout,
      resetAuth,
    }),
    [user, currentSessionId, isBootstrapping, login, register, logout, resetAuth]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
