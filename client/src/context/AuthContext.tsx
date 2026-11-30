// Auth state shared through the Context API: current user, login/register/logout.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { apiPost, refreshSession, setAccessToken, setUnauthorizedHandler } from "@/lib/api";
import { beginSession, endSession } from "@/lib/session";
import type { AuthResponse, Role, User } from "@/lib/types";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: Extract<Role, "student" | "teacher">;
  rollNumber?: string;
  department?: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore the session on page load via the httpOnly refresh-token cookie.
  useEffect(() => {
    let active = true;
    setUnauthorizedHandler(() => setUser(null));
    refreshSession().then((data) => {
      if (!active) return;
      setUser(data?.user ?? null);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const startSession = (data: AuthResponse) => {
    setAccessToken(data.accessToken);
    beginSession();
    setUser(data.user);
    return data.user;
  };

  const value: AuthContextValue = {
    user,
    loading,
    login: async (email, password) => startSession(await apiPost<AuthResponse>("/auth/login", { email, password })),
    register: async (input) => startSession(await apiPost<AuthResponse>("/auth/register", input)),
    logout: async () => {
      setAccessToken(null);
      await endSession("/login");
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
