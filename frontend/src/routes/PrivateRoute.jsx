import { Navigate, Outlet } from "react-router-dom";
import { homeFor, useAuth } from "../context/AuthContext";

export default function PrivateRoute({ allowedRoles }) {
  const { user, loading, sessionError, retry, logout } = useAuth();
  if (loading) return <div className="session-screen"><span className="spinner" /> Loading your workspace…</div>;
  if (sessionError) return <div className="session-screen"><p>{sessionError}</p><button className="btn primary" onClick={retry}>Retry</button><button className="btn secondary" onClick={logout}>Sign in again</button></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}
