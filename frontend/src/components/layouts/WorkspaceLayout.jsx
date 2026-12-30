import { useEffect, useState } from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import { LuLayoutDashboard, LuClipboardList, LuSquarePlus, LuUsersRound, LuCalendarDays, LuChartNoAxesCombined, LuBell, LuSettings, LuLogOut, LuMenu, LuX, LuCheckCheck } from "react-icons/lu";
import { useAuth } from "../../context/AuthContext";
import { Avatar } from "../workspace/UI";
import { readPreferences } from "../../utils/taskUtils";
import "../workspace/workspace.css";

const common = [
  ["Dashboard", "dashboard", LuLayoutDashboard],
  ["Calendar", "calendar", LuCalendarDays],
  ["Notifications", "notifications", LuBell],
  ["Settings", "settings", LuSettings],
];

export default function WorkspaceLayout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [preferences, setPreferences] = useState(() => readPreferences(user._id));
  const admin = user.role === "admin";
  const base = admin ? "/admin" : "/user";
  const entries = [
    common[0],
    [admin ? "Manage Tasks" : "My Tasks", "tasks", LuClipboardList],
    ...(admin ? [["Create Task", "create-task", LuSquarePlus], ["Team Members", "users", LuUsersRound]] : []),
    common[1],
    ...(admin ? [["Reports", "reports", LuChartNoAxesCombined]] : []),
    ...common.slice(2)
  ];
  useEffect(() => {
    const update = () => setPreferences(readPreferences(user._id));
    window.addEventListener("preferences-changed", update);
    return () => window.removeEventListener("preferences-changed", update);
  }, [user._id]);
  return <div className={`workspace theme-${preferences.theme} density-${preferences.density}`}>
    <header className="workspace-header">
      <div className="workspace-brand">
        <button className="icon-btn mobile-menu" onClick={() => setMobileOpen(v => !v)} aria-label={mobileOpen ? "Close menu" : "Open menu"}>{mobileOpen ? <LuX /> : <LuMenu />}</button>
        <Link to={base + "/dashboard"} className="brand-link"><span className="brand-icon"><LuCheckCheck /></span>Task Manager</Link>
      </div>
      <div className="top-actions">
        <Link to={base + "/notifications"} className="icon-btn" aria-label="Notifications"><LuBell /></Link>
        <div className="header-divider" />
        <Link className="header-profile" to={base + "/settings"}><Avatar user={user} size={34} /><span>{user.name}<small>{admin ? "Administrator" : "Team member"}</small></span></Link>
      </div>
    </header>
    {mobileOpen && <button className="mobile-shade" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}
    <aside className={`workspace-sidebar ${mobileOpen ? "open" : ""}`}>
      <div className="sidebar-profile"><Avatar user={user} size={68} /><strong>{user.name}</strong><span className="sidebar-email" title={user.email}>{user.email}</span><span className="role-pill">{admin ? "Admin" : "Member"}</span></div>
      <nav aria-label="Workspace navigation"><div className="nav-section">WORKSPACE</div>
        {entries.map(([label, path, Icon]) => <NavLink key={path} to={base + "/" + path} end={path === "dashboard"} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}><Icon size={19} /><span>{label}</span></NavLink>)}
      </nav>
      <div className="sidebar-bottom"><button onClick={logout} className="nav-item logout"><LuLogOut size={19} /> Logout</button></div>
    </aside>
    <main className="workspace-main"><Outlet /></main>
  </div>;
}
