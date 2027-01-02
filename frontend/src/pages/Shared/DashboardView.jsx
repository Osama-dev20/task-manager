import { Link } from "react-router-dom";
import { LuClipboardList, LuClock3, LuLoaderCircle, LuCircleCheck, LuArrowUpRight, LuCalendarClock, LuPlus } from "react-icons/lu";
import { canManageTasks, roleBase } from "../../utils/roles";
import { useAuth } from "../../context/AuthContext";
import { API_PATHS as P } from "../../utils/apiPaths";
import useResource from "../../hooks/useResource";
import { STATUSES, PRIORITIES, STATUS_COLORS, PRIORITY_COLORS, formatDate, taskUrl } from "../../utils/taskUtils";
import { Badge, Empty, PageHeader, ResourceState, TextLink } from "../../components/workspace/UI";

function Donut({ total, counts }) {
  let start = 0;
  const segments = STATUSES.map(status => {
    const end = start + (total ? (counts[status] || 0) / total * 100 : 0);
    const segment = `${STATUS_COLORS[status]} ${start}% ${end}%`;
    start = end;
    return segment;
  });
  return <div className="donut-layout">
    <div className="donut" style={{ background: total ? `conic-gradient(${segments.join(",")})` : "var(--line)" }} role="img" aria-label={STATUSES.map(s => `${s}: ${counts[s] || 0}`).join(", ")}>
      <div className="donut-center"><strong>{total}</strong><span>Total tasks</span></div>
    </div>
    <div className="chart-legend">{STATUSES.map(s => <div key={s}><span className="legend-dot" style={{ background: STATUS_COLORS[s] }} /><span>{s}</span><strong>{counts[s] || 0}</strong><small>{total ? Math.round((counts[s] || 0) / total * 100) : 0}%</small></div>)}</div>
  </div>;
}
function PriorityChart({ counts }) {
  const max = Math.max(1, ...PRIORITIES.map(p => counts[p] || 0));
  return <div className="priority-chart" role="img" aria-label={PRIORITIES.map(p => `${p}: ${counts[p] || 0}`).join(", ")}>
    {PRIORITIES.map(p => <div className="priority-column" key={p}>
      <div className="bar-track"><div className="bar-fill" style={{ height: `${(counts[p] || 0) / max * 100}%`, background: PRIORITY_COLORS[p] }}><span>{counts[p] || 0}</span></div></div>
      <span>{p}</span>
    </div>)}
  </div>;
}
export default function DashboardView() {
  const { user } = useAuth();
  const managing = canManageTasks(user.role);
  const resource = useResource(managing ? P.TASKS.GET_DASHBOARD_DATA : P.TASKS.GET_USER_DASHBOARD_DATA);
  const data = resource.data;
  const base = roleBase(user.role);
  const stats = data ? [
    ["Total Tasks", data.total, LuClipboardList, "blue"],
    ["Pending", data.byStatus.Pending || 0, LuClock3, "purple"],
    ["In Progress", data.byStatus["In Progress"] || 0, LuLoaderCircle, "cyan"],
    ["Completed", data.byStatus.Completed || 0, LuCircleCheck, "green"],
  ] : [];
  return <>
    <PageHeader title={`Welcome back, ${user.name.split(" ")[0]}`} subtitle={new Date().toLocaleDateString("en", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}>
      {managing && <Link className="btn primary" to={base + "/create-task"}><LuPlus /> Create task</Link>}
    </PageHeader>
    <ResourceState resource={resource}>
      {data && <>
        <div className="stats-grid">{stats.map(([label, count, Icon, tone]) => <Link key={label} to={base + "/tasks" + (label !== "Total Tasks" ? `?status=${encodeURIComponent(label)}` : "")} className="stat-card surface"><span className={`stat-icon ${tone}`}><Icon /></span><LuArrowUpRight className="stat-arrow" /><span className="stat-label">{label}</span><strong>{count}</strong></Link>)}</div>
        <div className="dashboard-charts"><section className="surface chart-card"><div className="section-head"><h2>Task distribution</h2><span className="muted small">By status</span></div><Donut total={data.total} counts={data.byStatus} /></section><section className="surface chart-card"><div className="section-head"><h2>Priority levels</h2><span className="muted small">Tasks</span></div><PriorityChart counts={data.byPriority} /></section></div>
        {data.overdue > 0 && <Link to={base + "/tasks?due=overdue"} className="overdue-banner"><LuCalendarClock /><span><strong>{data.overdue} overdue {data.overdue === 1 ? "task" : "tasks"}</strong> need attention.</span><LuArrowUpRight /></Link>}
        <section className="surface recent-card"><div className="section-head"><h2>Recent tasks</h2><TextLink to={base + "/tasks"}>View all tasks</TextLink></div>
          {data.recentTasks.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Task name</th><th>Status</th><th>Priority</th><th>Due date</th><th>Created</th></tr></thead><tbody>{data.recentTasks.map(t => <tr key={t._id}><td><Link className="task-name" to={taskUrl(user.role, t._id)}>{t.title}</Link></td><td><Badge value={t.status}/></td><td><Badge value={t.priority}/></td><td>{formatDate(t.dueDate)}</td><td>{formatDate(t.createdAt)}</td></tr>)}</tbody></table></div> : <Empty title="No tasks yet" message={managing ? "Create your first task to see activity here." : "Tasks assigned to you will appear here."} />}
        </section>
      </>}
    </ResourceState>
  </>;
}
