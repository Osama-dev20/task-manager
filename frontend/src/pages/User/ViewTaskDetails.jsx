import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { LuArrowLeft, LuCalendarDays, LuExternalLink, LuPencil, LuTrash2, LuUserRound, LuClipboardList } from "react-icons/lu";
import toast from "react-hot-toast";
import { canManageTasks, canManageAccounts, roleBase } from "../../utils/roles";
import { useAuth } from "../../context/AuthContext";
import { API_PATHS as P } from "../../utils/apiPaths";
import api from "../../utils/axiosinstance";
import { errorMessage } from "../../utils/services";
import { formatDate, safeLink, STATUSES } from "../../utils/taskUtils";
import useResource from "../../hooks/useResource";
import { Avatar, Badge, Empty, PageHeader, Progress, ResourceState } from "../../components/workspace/UI";

function TaskDetail({ task, role, refresh }) {
  const navigate = useNavigate();
  const managing = canManageTasks(role);
  const admin = canManageAccounts(role);
  const base = roleBase(role);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const checklist = task.todoChecklist || [];
  const done = checklist.filter(item => item.completed).length;
  async function update(url, body) {
    setBusy(true);
    try { await api.put(url, body); toast.success("Task updated"); refresh(); }
    catch (err) { toast.error(errorMessage(err)); }
    finally { setBusy(false); }
  }
  async function deleteTask() {
    setBusy(true);
    try { await api.delete(P.TASKS.DELETE_TASK(task._id)); toast.success("Task deleted"); navigate(base + "/tasks", { replace: true }); }
    catch (err) { toast.error(errorMessage(err)); setBusy(false); setConfirmDelete(false); }
  }
  return <>
    <PageHeader title={task.title} subtitle={`Created ${formatDate(task.createdAt)}`}>{managing && <Link className="btn secondary" to={`${base}/tasks/${task._id}/edit`}><LuPencil /> Edit task</Link>}{admin && <button className="btn danger" onClick={() => setConfirmDelete(true)} disabled={busy}><LuTrash2 /> Delete</button>}</PageHeader>
    <div className="task-form-layout"><div>
      <section className="surface form-panel"><div className="badge-row"><Badge value={task.status} /><Badge value={task.priority} priority /></div><h2>Description</h2><p className="description-text">{task.description || "No description has been added."}</p><hr className="soft-divider" />
        <div className="section-head"><h2>Task checklist</h2><span className="muted small">{done} of {checklist.length} complete</span></div><Progress value={task.progress} status={task.status} />
        {checklist.length ? <div className="checklist">{checklist.map((item, i) => <label key={item._id || i} className={`check-row ${item.completed ? "done" : ""}`}><input type="checkbox" checked={item.completed} disabled={busy} onChange={e => update(P.TASKS.UPDATE_TODO_CHECKLIST(task._id), { todoChecklist: checklist.map((c, n) => n === i ? { ...c, completed: e.target.checked } : c) })} /><span>{item.text}</span></label>)}</div> : <Empty icon={LuClipboardList} title="No checklist items" message="You can update the overall status instead." />}
      </section>
      <section className="surface form-panel detail-attachments"><h2>Attachments</h2>{task.attachments?.length ? task.attachments.map((a, i) => safeLink(a) ? <a key={i} href={safeLink(a)} target="_blank" rel="noopener noreferrer" className="attachment-link"><span>{a}</span><LuExternalLink /></a> : <span key={i} className="attachment-link">{a}</span>) : <p className="muted small">No attachments added.</p>}</section>
    </div><aside className="form-side"><section className="surface form-panel"><h2>Task details</h2><div className="detail-meta"><LuCalendarDays /><span>Due date<strong>{formatDate(task.dueDate)}</strong></span></div><hr className="soft-divider" /><label className="form-field">Update status<select value={task.status} disabled={busy} onChange={e => update(P.TASKS.UPDATE_TASK_STATUS(task._id), { status: e.target.value })}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></label><p className="muted small">Checklist changes automatically update progress and status.</p></section><section className="surface form-panel"><h2>Assigned members</h2>{task.assignedTo?.length ? task.assignedTo.map((u, i) => <div className="assigned-member" key={u?._id || i}><Avatar user={u} /><span><strong>{u.name || "Member"}</strong><small>{u.email}</small></span></div>) : <p className="muted small"><LuUserRound /> No assigned members.</p>}</section></aside></div>
    {confirmDelete && <div className="modal-backdrop" onClick={() => !busy && setConfirmDelete(false)}><section className="surface modal" role="dialog" aria-modal="true" aria-labelledby="delete-title" onClick={e => e.stopPropagation()}><h2 id="delete-title">Delete this task?</h2><p>This permanently removes the task and its checklist.</p><div className="heading-actions"><button className="btn secondary" disabled={busy} onClick={() => setConfirmDelete(false)}>Cancel</button><button className="btn danger solid" disabled={busy} onClick={deleteTask}>{busy ? "Deleting…" : "Delete task"}</button></div></section></div>}
  </>;
}
export default function ViewTaskDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const resource = useResource(P.TASKS.GET_TASK_BY_ID(id));
  return <><Link className="back-link" to={roleBase(user.role) + "/tasks"}><LuArrowLeft /> Back to tasks</Link><ResourceState resource={resource}>{resource.data && <TaskDetail task={resource.data} role={user.role} refresh={resource.refresh} />}</ResourceState></>;
}
