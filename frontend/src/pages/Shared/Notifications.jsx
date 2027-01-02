import { useState } from "react";
import { Link } from "react-router-dom";
import { LuBell, LuCalendarClock, LuTriangleAlert, LuArrowUpRight } from "react-icons/lu";
import { roleBase } from "../../utils/roles";
import { useAuth } from "../../context/AuthContext";
import { API_PATHS as P } from "../../utils/apiPaths";
import { formatDate, readPreferences, taskUrl } from "../../utils/taskUtils";
import useResource from "../../hooks/useResource";
import { Badge, Empty, PageHeader, ResourceState } from "../../components/workspace/UI";

export default function Notifications() {
  const { user } = useAuth();
  const resource = useResource(P.TASKS.GET_ALL_TASKS);
  const alerts = readPreferences(user._id).alerts;
  const [now] = useState(() => Date.now());
  const items = (resource.data?.tasks || []).filter(t => t.status !== "Completed" && new Date(t.dueDate).getTime() - now < 3 * 864e5).sort((a,b) => new Date(a.dueDate) - new Date(b.dueDate));
  return <><PageHeader title="Notifications" subtitle="Deadline reminders generated from your current tasks." />
    <ResourceState resource={resource}><section className="surface notifications-panel">
      {!alerts ? <Empty icon={LuBell} title="Deadline reminders are off" message="Enable reminders in Settings." action={<Link className="btn secondary" to={roleBase(user.role) + "/settings"}>Open settings</Link>} /> : items.length ? <>{items.map(t => { const late = new Date(t.dueDate).getTime() < now; return <Link key={t._id} to={taskUrl(user.role, t._id)} className="notification-row"><span className={`notification-icon ${late ? "red" : "blue"}`}>{late ? <LuTriangleAlert /> : <LuCalendarClock />}</span><div><strong>{late ? "Overdue" : "Due soon"}: {t.title}</strong><p>Due {formatDate(t.dueDate)}</p></div><Badge value={t.priority} /><LuArrowUpRight /></Link>; })}</> : <Empty title="You're all caught up" message="No overdue tasks or upcoming deadlines in the next three days." icon={LuBell} />}
    </section></ResourceState>
  </>;
}
