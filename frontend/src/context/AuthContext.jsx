import { useCallback, useEffect, useMemo, useState } from "react";
import {
  demoLogin,
  fetchMe,
  getStoredToken,
  loginUser,
  registerUser,
  setStoredToken,
} from "../services/api";
import { IS_DEMO_MODE } from "../utils/constants";
import { AuthContext } from "./useAuth";

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [authLoading, setAuthLoading] = useState(() => Boolean(getStoredToken()));

  const clearSession = useCallback(() => {
    setStoredToken("");
    setToken("");
    setSession(null);
  }, []);

  useEffect(() => {
    let active = true;
    const existingToken = getStoredToken();
    if (!existingToken) {
      setAuthLoading(false);
      return;
    }

    async function restore() {
      try {
        const data = await fetchMe(existingToken);
        if (active && data?.user) {
          setSession(data.user);
          setToken(existingToken);
        }
      } catch {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }

    restore();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const saveSession = useCallback((nextToken, nextUser) => {
    setStoredToken(nextToken);
    setToken(nextToken);
    setSession(nextUser);
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      const normalizedEmail = String(email || "").trim().toLowerCase();
      if (!normalizedEmail || !normalizedEmail.includes("@")) {
        return { ok: false, error: "Enter a valid email address." };
      }
      if (!password) {
        return { ok: false, error: "Password is required." };
      }
      try {
        const data = await loginUser(normalizedEmail, password);
        saveSession(data.access_token, data.user);
        return { ok: true, user: data.user };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Unable to sign in right now.",
        };
      }
    },
    [saveSession],
  );

  const register = useCallback(
    async (payload) => {
      try {
        const data = await registerUser(payload);
        saveSession(data.access_token, data.user);
        return { ok: true, user: data.user };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Unable to create account right now.",
          fields: err?.payload?.fields || {},
        };
      }
    },
    [saveSession],
  );

  const loginDemo = useCallback(
    async (roleKey) => {
      if (!IS_DEMO_MODE) {
        return { ok: false, error: "Demo role entry is disabled in this environment." };
      }
      try {
        const data = await demoLogin(roleKey);
        saveSession(data.access_token, data.user);
        return { ok: true, user: data.user };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Unable to start demo session.",
        };
      }
    },
    [saveSession],
  );

  const refreshSession = useCallback(async () => {
    const existingToken = getStoredToken();
    if (!existingToken) return null;
    try {
      const data = await fetchMe(existingToken);
      if (data?.user) {
        setSession(data.user);
        return data.user;
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  const value = useMemo(
    () => ({
      session,
      token,
      authLoading,
      isAuthenticated: Boolean(session && token),
      login,
      register,
      loginDemo,
      refreshSession,
      signOut: clearSession,
    }),
    [session, token, authLoading, login, register, loginDemo, refreshSession, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
