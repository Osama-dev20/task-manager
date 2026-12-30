import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "./AuthContext";
import api from "../utils/axiosinstance";
import { API_PATHS as P } from "../utils/apiPaths";
import { errorMessage } from "../utils/services";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token")));
  const [sessionError, setSessionError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setUser(null);
    setLoading(false);
    setSessionError("");
  }, []);
  useEffect(() => {
    window.addEventListener("session-expired", logout);
    return () => window.removeEventListener("session-expired", logout);
  }, [logout]);
  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    const controller = new AbortController();
    api.get(P.AUTH.GET_PROFILE, { signal: controller.signal }).then(({ data }) => {
      setUser(data);
      setSessionError("");
    }).catch((err) => {
      if (controller.signal.aborted) return;
      if (err.response?.status === 401 || err.response?.status === 404) logout();
      else setSessionError(errorMessage(err));
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt, logout]);

  function establishSession(data) {
    localStorage.setItem("token", data.token);
    setUser(data.user);
    setSessionError("");
    setLoading(false);
    return data.user;
  }
  function retry() { setLoading(true); setSessionError(""); setAttempt(n => n + 1); }
  return <AuthContext.Provider value={{ user, loading, sessionError, retry, establishSession, logout, setUser }}>{children}</AuthContext.Provider>;
}
