"use client";
import { createContext, useContext, useEffect, useState } from "react";

/* ── Apple auth */

export interface User { name: string; email: string; avatar: string; }

interface AuthCtx {
  user: User | null;
  token: string | null;
  login: (u: User, token?: string) => void;
  logout: () => void;
}

const SESSION_DAYS = 30;

const Ctx = createContext<AuthCtx>({
  user: null, token: null, login: () => { }, logout: () => { },
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  // Restore session (expires after SESSION_DAYS)
  useEffect(() => {
    try {
      const u = localStorage.getItem("apple-user");
      const t = localStorage.getItem("apple-token");
      const exp = Number(localStorage.getItem("apple-token-exp") ?? 0);
      if (u && t && exp > Date.now()) {
        setUser(JSON.parse(u));
        setToken(t);
      } else {
        localStorage.removeItem("apple-user");
        localStorage.removeItem("apple-token");
        localStorage.removeItem("apple-token-exp");
      }
    } catch { /*start clean */ }
  }, []);

  const login = (u: User, apiToken?: string) => {
    const t = apiToken ?? `apple_${crypto.randomUUID()}`;
    const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
    setUser(u);
    setToken(t);
    try {
      localStorage.setItem("apple-user", JSON.stringify(u));
      localStorage.setItem("apple-token", t);
      localStorage.setItem("apple-token-exp", String(exp));
    } catch { /* storage unavailable */ }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    try {
      localStorage.removeItem("apple-user");
      localStorage.removeItem("apple-token");
      localStorage.removeItem("apple-token-exp");
    } catch { /* ignore */ }
  };

  return (
    <Ctx.Provider value={{ user, token, login, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
