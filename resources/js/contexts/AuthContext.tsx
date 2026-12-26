import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiGet, apiPost, setStoredToken } from "@/lib/api";
import { UserItem } from "@/types";

interface ToastMessage {
  id: number;
  text: string;
  type: "success" | "error" | "info";
}

interface AuthContextValue {
  user: UserItem | null;
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<UserItem>;
  register: (name: string, email: string, password: string) => Promise<UserItem>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  notify: (text: string, type?: "success" | "error" | "info") => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: "success" | "error" | "info" = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiGet<{ user: UserItem }>("/auth/me");
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await apiPost<{ user: UserItem; access_token: string }>("/auth/login", {
      email,
      password,
    });
    setStoredToken(res.access_token);
    setUser(res.user);
    notify(`Bienvenue, ${res.user.name}`, "success");
    return res.user;
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await apiPost<{ user: UserItem; access_token: string }>("/auth/register", {
      name,
      email,
      password,
    });
    setStoredToken(res.access_token);
    setUser(res.user);
    notify(`Compte créé — bienvenue ${res.user.name}`, "success");
    return res.user;
  };

  const logout = async () => {
    try {
      await apiPost("/auth/logout");
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
    notify("Déconnexion effectuée", "info");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin: user?.role === "admin",
        login,
        register,
        logout,
        refreshUser,
        notify,
      }}
    >
      {children}

      {/* Global Toast Container */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-lg border px-4 py-2.5 text-sm font-medium shadow-xl backdrop-blur-md transition-all ${
                t.type === "success"
                  ? "border-emerald-500/40 bg-zinc-900/95 text-emerald-300"
                  : t.type === "error"
                  ? "border-red-500/40 bg-zinc-900/95 text-red-300"
                  : "border-zinc-700 bg-zinc-900/95 text-zinc-100"
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
