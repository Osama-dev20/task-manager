import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LuPlus, LuDownload, LuCalendarDays, LuPaperclip, LuArrowUpRight, LuChevronLeft, LuChevronRight, LuX, LuSlidersHorizontal } from "react-icons/lu";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { canManageTasks, roleBase } from "../../utils/roles";
import api from "../../utils/axiosinstance";
import { API_PATHS as P } from "../../utils/apiPaths";
import { downloadReport } from "../../utils/services";
import { STATUSES, PRIORITIES, STATUS_COLORS, formatDate, taskUrl } from "../../utils/taskUtils";
import useResource from "../../hooks/useResource";
import { AvatarGroup, Badge, Empty, PageHeader, Progress, ResourceState, SearchField } from "../../components/workspace/UI";

const PAGE_SIZE = 9;
function TaskCard({ task, role, selected, onSelect, managing }) {
  const checklist = task.todoChecklist || [];
  const done = checklist.filter(t => t.completed).length;
  return <article className="surface task-card" style={{ "--accent": STATUS_COLORS[task.status] }}>
    <div className="task-card-top"><Badge value={task.status} /><Badge value={task.priority} priority />{managing && <input className="task-select" type="checkbox" checked={selected} onChange={onSelect} aria-label={`Select ${task.title}`} />}</div>
    <Link to={taskUrl(role, task._id)} className="task-card-body"><h3>{task.title}<LuArrowUpRight /></h3><p>{task.description || "No description provided."}</p></Link>
    <div className="task-progress"><div className="mini-label">Checklist <strong>{done}/{checklist.length}</strong></div><Progress value={task.progress} status={task.status} /></div>
    <div className="task-dates"><div><span>Created</span><strong>{formatDate(task.createdAt)}</strong></div><div><span>Due date</span><strong className={task.status !== "Completed" && new Date(task.dueDate) < new Date() ? "late" : ""}><LuCalendarDays /> {formatDate(task.dueDate)}</strong></div></div>
    <div className="task-card-footer"><AvatarGroup users={task.assignedTo} /><span className="attachment-count"><LuPaperclip /> {task.attachments?.length || 0}</span></div>
  </article>;
}

export default function TaskList() {
  const { user } = useAuth();
  const managing = canManageTasks(user.role);
  const base = roleBase(user.role);
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("All");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [bulkStatus, setBulkStatus] = useState("Completed");
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const resource = useResource(P.TASKS.GET_ALL_TASKS);
  const tasks = resource.data?.tasks || [];
  const status = STATUSES.includes(params.get("status")) ? params.get("status") : "All";
  const overdue = params.get("due") === "overdue";
  const filtered = tasks.filter(t => (status === "All" || t.status === status) && (priority === "All" || t.priority === priority)
    && (!overdue || (t.status !== "Completed" && new Date(t.dueDate) < new Date()))
    && `${t.title} ${t.description || ""} ${(t.assignedTo || []).map(u => u.name).join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => sort === "due" ? new Date(a.dueDate) - new Date(b.dueDate) : sort === "priority" ? PRIORITIES.indexOf(b.priority) - PRIORITIES.indexOf(a.priority) : sort === "title" ? a.title.localeCompare(b.title) : new Date(b.createdAt) - new Date(a.createdAt));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const select = id => setSelected(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]);
  function resetSelection() { setSelected([]); setPage(1); }
  async function bulkUpdate() {
    setBusy(true);
    const results = await Promise.allSettled(selected.map(id => api.put(P.TASKS.UPDATE_TASK_STATUS(id), { status: bulkStatus })));
    const success = results.filter(r => r.status === "fulfilled").length;
    if (success) toast.success(`${success} task(s) updated`);
    if (success < results.length) toast.error(`${results.length - success} task(s) could not be updated.`);
    setSelected(ids => ids.filter((_, index) => results[index]?.status === "rejected"));
    setBusy(false); resource.refresh();
  }
  async function exportTasks() {
    setExporting(true);
    try { await downloadReport("tasks"); toast.success("Report downloaded"); }
    catch { toast.error("Could not download the report."); }
    finally { setExporting(false); }
  }
  return <>
    <PageHeader title={managing ? "Manage tasks" : "My tasks"} subtitle={managing ? "Organize assignments and keep your team's work on track." : "View your assignments and track your progress."}>
      {managing && <><button className="btn secondary" onClick={exportTasks} disabled={exporting}><LuDownload /> {exporting ? "Downloading…" : "Export Excel"}</button><Link className="btn primary" to={base + "/create-task"}><LuPlus /> New task</Link></>}
    </PageHeader>
    <ResourceState resource={resource}>
      <div className="surface task-toolbar">
        <div className="tabs" role="group" aria-label="Filter by status">{["All", ...STATUSES].map(s => <button className={status === s ? "active" : ""} key={s} onClick={() => { setParams(s === "All" ? {} : { status: s }); resetSelection(); }}>{s}<span>{resource.data?.summary?.[s] || 0}</span></button>)}</div>
        <div className="filters"><SearchField value={query} onChange={v => {setQuery(v);resetSelection();}}/><div className="filter-controls"><LuSlidersHorizontal className="muted" /><select aria-label="Priority" value={priority} onChange={e => {setPriority(e.target.value);resetSelection();}}><option value="All">All priorities</option>{PRIORITIES.map(p => <option key={p}>{p}</option>)}</select><select aria-label="Sort tasks" value={sort} onChange={e => {setSort(e.target.value);resetSelection();}}><option value="newest">Newest first</option><option value="due">Due date</option><option value="priority">Highest priority</option><option value="title">Name A–Z</option></select></div></div>
      </div>
      {overdue && <button className="filter-chip" onClick={() => { setParams({}); resetSelection(); }}>Overdue only <LuX /></button>}
      <div className="list-caption"><span>{filtered.length} {filtered.length === 1 ? "task" : "tasks"}</span>{managing && !!visible.length && <label><input type="checkbox" checked={visible.every(t => selected.includes(t._id))} onChange={e => setSelected(ids => e.target.checked ? [...new Set([...ids, ...visible.map(t => t._id)])] : ids.filter(id => !visible.some(t => t._id === id)))} /> Select page</label>}</div>
      {!!selected.length && <div className="bulk-bar"><strong>{selected.length} selected</strong><select value={bulkStatus} aria-label="New status for selected tasks" onChange={e => setBulkStatus(e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select><button className="btn primary" disabled={busy} onClick={bulkUpdate}>{busy ? "Updating…" : "Update status"}</button><button className="icon-btn" aria-label="Clear selection" onClick={() => setSelected([])}><LuX /></button></div>}
      {visible.length ? <div className="task-grid">{visible.map(t => <TaskCard key={t._id} task={t} role={user.role} managing={managing} selected={selected.includes(t._id)} onSelect={() => select(t._id)} />)}</div> : <div className="surface"><Empty title="No matching tasks" message="Try a different search or filter." action={managing && tasks.length === 0 ? <Link className="btn primary" to={base + "/create-task"}><LuPlus /> Create a task</Link> : <button className="btn secondary" onClick={() => {setQuery("");setPriority("All");setParams({});resetSelection();}}>Clear filters</button>} /></div>}
      {pages > 1 && <div className="pagination"><span>Page {current} of {pages}</span><button className="icon-btn" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}><LuChevronLeft /></button><button className="icon-btn" aria-label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)}><LuChevronRight /></button></div>}
    </ResourceState>
  </>;
}
