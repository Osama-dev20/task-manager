import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Login from "./pages/Auth/Login";
import SignUp from "./pages/Auth/SignUp";
import Dashboard from "./pages/Admin/Dashboard";
import CreateTask from "./pages/Admin/CreateTask";
import ManageUsers from "./pages/Admin/ManageUsers";
import ManageTasks from "./pages/Admin/ManageTasks";
import UserDashboard from "./pages/User/UserDashboard";
import MyTasks from "./pages/User/MyTasks";
import ViewTaskDetails from "./pages/User/ViewTaskDetails";
import Calendar from "./pages/Shared/Calendar";
import Notifications from "./pages/Shared/Notifications";
import Settings from "./pages/Shared/Settings";
import Reports from "./pages/Admin/Reports";
import PrivateRoute from "./routes/PrivateRoute";
import WorkspaceLayout from "./components/layouts/WorkspaceLayout";
import AuthProvider from "./context/AuthProvider";
import { useAuth, homeFor } from "./context/AuthContext";
import { ROLES, roleBase } from "./utils/roles";

function Home() {
  const {user, loading, sessionError, retry, logout} = useAuth();
  if (loading) return <div className="session-screen"><span className="spinner" /> Loading your workspace…</div>;
  if (sessionError) return <div className="session-screen"><p>{sessionError}</p><button className="btn primary" onClick={retry}>Retry</button><button className="btn secondary" onClick={logout}>Sign in again</button></div>;
  return <Navigate replace to={user ? homeFor(user.role) : "/login"} />;
}
export default function App() {
  return <AuthProvider><BrowserRouter><Toaster position="top-right" toastOptions={{duration: 3500}}/>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      {[ROLES.ADMIN, ROLES.MANAGER].map(role => (
        <Route key={role} element={<PrivateRoute allowedRoles={[role]} />}>
          <Route path={roleBase(role)} element={<WorkspaceLayout key={role} />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="tasks" element={<ManageTasks />} />
            <Route path="tasks/:id" element={<ViewTaskDetails />} />
            <Route path="tasks/:id/edit" element={<CreateTask />} />
            <Route path="create-task" element={<CreateTask />} />
            <Route path="users" element={<ManageUsers />} />
            <Route path="calendar" element={<Calendar />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Route>
      ))}
      <Route element={<PrivateRoute allowedRoles={["member"]} />}>
        <Route path="/user" element={<WorkspaceLayout key="member" />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<UserDashboard />} />
          <Route path="tasks" element={<MyTasks />} />
          <Route path="tasks/:id" element={<ViewTaskDetails />} />
          <Route path="task/:id" element={<ViewTaskDetails />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>
      <Route path="*" element={<Home />} />
    </Routes>
  </BrowserRouter></AuthProvider>;
}
