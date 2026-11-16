import { createContext, useCallback, useContext, useMemo, useState } from "react";
import * as api from "./authApi.js";

const AuthContext = createContext(null);

// Holds the signed-in user for the whole site. Pages read it with useAuth().
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => api.getSession());

  const signIn = useCallback(async (email, password) => {
    const u = await api.signIn(email, password);
    setUser(u);
    return u;
  }, []);

  const signOut = useCallback(async () => {
    await api.signOut();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (details) => {
    const u = await api.updateProfile(user.id, details);
    setUser(u);
    return u;
  }, [user]);

  const value = useMemo(() => ({ user, signIn, signOut, updateProfile }), [user, signIn, signOut, updateProfile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
