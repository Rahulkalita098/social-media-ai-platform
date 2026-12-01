"use client";
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import * as api from "@/lib/api";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true until the first session check finishes

  useEffect(() => {
    api.setAuthFailureHandler(() => setUser(null));
    api.refreshOnce().then(setUser).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => { const u = await api.login(email, password); setUser(u); return u; }, []);
  const register = useCallback(async (data) => { const u = await api.register(data); setUser(u); return u; }, []);
  const logout = useCallback(async () => { await api.logout(); setUser(null); }, []);

  return <AuthCtx.Provider value={{ user, loading, login, register, logout }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
