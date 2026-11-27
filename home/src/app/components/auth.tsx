"use client";
import { createContext, useContext, useEffect, useState } from "react";

export interface User { name: string; email: string; avatar: string; }
interface AuthCtx {
  user: User | null;
  login: (u: User) => void;
  logout: () => void;
}

const Ctx = createContext<AuthCtx>({ user: null, login: () => { }, logout: () => { } });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    try {
      const s = localStorage.getItem("apple-user");
      if (s) setUser(JSON.parse(s));
    } catch { }
  }, []);

  const login = (u: User) => {
    setUser(u);
    try { localStorage.setItem("apple-user", JSON.stringify(u)); } catch { }
  };

  const logout = () => {
    setUser(null);
    try { localStorage.removeItem("apple-user"); } catch { }
  };

  return <Ctx.Provider value={{ user, login, logout }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
