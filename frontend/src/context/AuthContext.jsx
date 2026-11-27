import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api";
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
  });
  const [loading, setLoading] = useState(false);
  const saveSession = (data) => {
    localStorage.setItem("accessToken", data.accessToken);
    if (data.refreshToken) localStorage.setItem("refreshToken", data.refreshToken);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
  };
  const login = async (email, password) => saveSession(await api("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }));
  const register = async (form) => saveSession(await api("/auth/register", { method: "POST", body: JSON.stringify(form) }));
  const logout = async () => {
    try { await api("/auth/logout", { method: "POST" }); } catch {}
    ["accessToken", "refreshToken", "user"].forEach(k => localStorage.removeItem(k));
    setUser(null);
  };
  useEffect(() => { if (user) setLoading(false); }, []);
  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
