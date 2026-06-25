import { createContext, useContext, useEffect, useState, useCallback } from "react";
import * as SecureStore from "expo-secure-store";
import { api, setAuthToken } from "./api";

const KEY = "waasw_token";

interface User {
  id: string;
  email: string;
  name: string | null;
}
interface AuthCtx {
  ready: boolean;
  token: string | null;
  user: User | null;
  signIn: (email: string, password: string, mode: "login" | "register", name?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setTok] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    (async () => {
      const stored = await SecureStore.getItemAsync(KEY).catch(() => null);
      if (stored) {
        setAuthToken(stored);
        setTok(stored);
      }
      setReady(true);
    })();
  }, []);

  const signIn = useCallback(
    async (email: string, password: string, mode: "login" | "register", name?: string) => {
      const path = mode === "login" ? "/auth/login" : "/auth/register";
      const res = await api<{ token: string; user: User }>(path, {
        method: "POST",
        json: { email, password, name },
      });
      setAuthToken(res.token);
      await SecureStore.setItemAsync(KEY, res.token);
      setTok(res.token);
      setUser(res.user);
    },
    [],
  );

  const signOut = useCallback(async () => {
    setAuthToken(null);
    await SecureStore.deleteItemAsync(KEY).catch(() => {});
    setTok(null);
    setUser(null);
  }, []);

  return (
    <Ctx.Provider value={{ ready, token, user, signIn, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth outside provider");
  return c;
}
