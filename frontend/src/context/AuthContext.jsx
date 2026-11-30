import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client";
 
// Context = a box of shared data that any component can read,
// so we don't have to pass "user" down through props on every page.
const AuthContext = createContext(null);
 
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = not logged in
  const [loading, setLoading] = useState(true); // true while we check for a saved login
 
  // Ask Django "who am I?" using the saved token (GET /api/me/)
  async function loadUser() {
    try {
      const res = await api.get("/me/");
      setUser(res.data); // { id, username, email, profile: { role, household } }
    } catch {
      setUser(null);
    }
  }
 
  // Runs once when the app first opens (including after a page refresh).
  // If a token is saved, restore the user. This is what keeps you logged in.
  useEffect(() => {
    async function init() {
      if (localStorage.getItem("access")) {
        await loadUser();
      }
      setLoading(false);
    }
    init();
  }, []);
 
  async function login(username, password) {
    const res = await api.post("/auth/login/", { username, password });
    localStorage.setItem("access", res.data.access);
    localStorage.setItem("refresh", res.data.refresh);
    await loadUser();
  }
 
  async function register(username, email, password) {
    await api.post("/auth/register/", { username, email, password });
    await login(username, password); // registering doesn't log you in, so do it now
  }
 
  function logout() {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    setUser(null);
  }
 
  // Everything other components are allowed to use.
  // refreshUser lets a page reload the user, e.g. after creating a household.
  const value = { user, loading, login, register, logout, refreshUser: loadUser };
 
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
 
// A shortcut so pages can write: const { user, login } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}
 