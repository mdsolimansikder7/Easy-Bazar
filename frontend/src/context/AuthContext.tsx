"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { apiFetch, getStoredToken, setStoredToken } from "@/lib/api";

export interface AdminUserInfo {
  id: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  address: string;
  avatar: string;
  role: string;
  permissions?: string[];
  authVerifiedBy?: string;
}

interface AuthContextValue {
  user: AdminUserInfo | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUserInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const token = getStoredToken();
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }
      const data = await apiFetch<{ user: AdminUserInfo }>("/api/admin-auth/me");
      setUser(data.user);
    } catch {
      setUser(null);
      setStoredToken(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (identifier: string, password: string) => {
    const data = await apiFetch<{ token: string; user: AdminUserInfo }>(
      "/api/admin-auth/login",
      {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      }
    );
    setStoredToken(data.token);
    setUser(data.user);
  };

  const logout = async () => {
    try {
      await apiFetch("/api/admin-auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
    window.location.href = "/login";
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
