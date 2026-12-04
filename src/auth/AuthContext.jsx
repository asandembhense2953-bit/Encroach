import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as api from "./api.js";

const AuthContext = createContext(null);

// Holds the signed-in user for the whole site. Pages read it with useAuth().
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!api.getToken());

  // After a page refresh, ask the backend who the saved token belongs to
  useEffect(() => {
    if (!api.getToken()) return;
    api
      .get("/users/me")
      .then((d) => setUser(d.user))
      .catch(() => api.setToken(null))
      .finally(() => setReady(true));
  }, []);

  const startSession = useCallback((data) => {
    api.setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const signIn = useCallback(async (email, password) => startSession(await api.post("/auth/signin", { email, password })), [startSession]);

  // Creates the account. If the backend sends back a token, the person is signed in straight away.
  const signUp = useCallback(
    async (details) => {
      const data = await api.post("/auth/signup", details);
      if (data?.token && data?.user) startSession(data);
      return data;
    },
    [startSession]
  );

  const signOut = useCallback(() => {
    api.setToken(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (details) => {
    const d = await api.put("/users/me", details);
    setUser(d.user);
    return d.user;
  }, []);

  const refreshUser = useCallback(async () => setUser((await api.get("/users/me")).user), []);

  const value = useMemo(
    () => ({ user, ready, signIn, signUp, signOut, startSession, updateProfile, refreshUser }),
    [user, ready, signIn, signUp, signOut, startSession, updateProfile, refreshUser]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}