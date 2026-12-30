import { useState } from "react";
import { Link } from "react-router-dom";
import { LuCircleAlert, LuArrowRight, LuInbox, LuRefreshCw, LuSearch, LuUserRound } from "react-icons/lu";
import { initial, safeLink, slug } from "../../utils/taskUtils";

export function Avatar({ user, size = 36 }) {
  const [failed, setFailed] = useState(false);
  const src = safeLink(user?.profileImageUrl);
  return <span className="avatar" style={{ width: size, height: size }} title={user?.name || "Member"}>
    {src && !failed ? <img src={src} alt={user?.name || "Member"} onError={() => setFailed(true)} /> : user?.name ? initial(user.name) : <LuUserRound />}
  </span>;
}
export function AvatarGroup({ users = [] }) {
  return <div className="avatar-stack" aria-label={users.map(u => u?.name).filter(Boolean).join(", ") || "Unassigned"}>
    {users.slice(0, 4).map((u, i) => <Avatar key={u?._id || i} user={u} size={30} />)}
    {users.length > 4 && <span className="avatar extra">+{users.length - 4}</span>}
    {!users.length && <span className="muted small">Unassigned</span>}
  </div>;
}
export function Badge({ value, priority = false }) {
  return <span className={`badge ${slug(value)}`}>{value}{priority ? " priority" : ""}</span>;
}
export function Progress({ value = 0, status = "Pending" }) {
  const percent = Math.max(0, Math.min(100, Number(value) || 0));
  return <div className="progress-wrap"><div className={`progress ${slug(status)}`} role="progressbar" aria-label="Completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><div style={{ width: `${percent}%` }} /></div><span>{percent}%</span></div>;
}
export function PageHeader({ title, subtitle, children }) {
  return <div className="page-heading"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{children && <div className="heading-actions">{children}</div>}</div>;
}
export function Empty({ title = "Nothing here yet", message, action, icon: Icon = LuInbox }) {
  return <div className="empty"><div className="empty-icon"><Icon /></div><h3>{title}</h3>{message && <p>{message}</p>}{action}</div>;
}
export function ResourceState({ resource, children }) {
  if (resource.loading) return <div className="surface resource-state"><span className="spinner" /> Loading…</div>;
  if (resource.error) return <div className="surface resource-state error-state" role="alert"><LuCircleAlert size={22} /><p>{resource.error}</p><button onClick={resource.refresh} className="btn secondary"><LuRefreshCw /> Retry</button></div>;
  return children;
}
export function SearchField({ value, onChange, placeholder = "Search tasks…" }) {
  return <label className="search-field"><LuSearch /><input aria-label={placeholder} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} /></label>;
}
export function TextLink({ to, children }) { return <Link className="text-link" to={to}>{children}<LuArrowRight /></Link>; }
