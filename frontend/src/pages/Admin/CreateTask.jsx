import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { LuArrowLeft, LuPlus, LuTrash2, LuLink2, LuCheck, LuSave } from "react-icons/lu";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { roleBase } from "../../utils/roles";
import api from "../../utils/axiosinstance";
import { API_PATHS as P } from "../../utils/apiPaths";
import { errorMessage } from "../../utils/services";
import { dateKey, todayKey, getId, PRIORITIES, safeLink } from "../../utils/taskUtils";
import useResource from "../../hooks/useResource";
import { Avatar, PageHeader, ResourceState, SearchField } from "../../components/workspace/UI";

function TaskForm({ task, users }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const base = roleBase(user.role);
  const [form, setForm] = useState(() => ({
    title: task?.title || "", description: task?.description || "",
    priority: task?.priority || "Medium", dueDate: dateKey(task?.dueDate) || todayKey(),
    assignedTo: (task?.assignedTo || []).map(getId).filter(Boolean),
    todoChecklist: task?.todoChecklist || [], attachments: task?.attachments || []
  }));
  const [todo, setTodo] = useState("");
  const [attachment, setAttachment] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const update = (name, value) => setForm(f => ({ ...f, [name]: value }));
  const addTodo = () => {
    if (!todo.trim()) return;
    update("todoChecklist", [...form.todoChecklist, { text: todo.trim(), completed: false }]); setTodo("");
  };
  const addAttachment = () => {
    const url = safeLink(attachment.trim());
    if (!url) { toast.error("Enter a valid http or https link."); return; }
    if (form.attachments.includes(url)) { toast.error("This link is already added."); return; }
    update("attachments", [...form.attachments, url]); setAttachment("");
  };
  async function submit(e) {
    e.preventDefault(); setError("");
    if (!form.title.trim() || !form.dueDate) { setError("Task title and due date are required."); return; }
    if (todo.trim() || attachment.trim()) { setError("Add or clear the pending checklist item or attachment before saving."); return; }
    setBusy(true);
    try {
      const body = { ...form, title: form.title.trim(), description: form.description.trim() };
      const { data } = task ? await api.put(P.TASKS.UPDATE_TASK(task._id), body) : await api.post(P.TASKS.CREATE_TASK, body);
      toast.success(task ? "Task updated" : "Task created");
      navigate(`${base}/tasks/${data.task._id}`);
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  const matching = users.filter(u => `${u.name} ${u.email}`.toLowerCase().includes(query.toLowerCase()));
  return <form onSubmit={submit} className="task-form-layout">
    <div className="surface form-panel"><h2>Task information</h2>
      <label className="form-field"><span>Task title <span className="required">*</span></span><input required maxLength={150} placeholder="e.g. Design the homepage" value={form.title} onChange={e => update("title", e.target.value)} /></label>
      <label className="form-field">Description<textarea rows={5} placeholder="Describe the task and expected results…" value={form.description} onChange={e => update("description", e.target.value)} /></label>
      <div className="form-grid"><label className="form-field">Priority<select value={form.priority} onChange={e => update("priority", e.target.value)}>{PRIORITIES.map(p => <option key={p}>{p}</option>)}</select></label><label className="form-field"><span>Due date <span className="required">*</span></span><input type="date" required value={form.dueDate} onChange={e => update("dueDate", e.target.value)} /></label></div>
      <hr className="soft-divider" />
      <div className="section-head"><h2>Checklist</h2><span className="muted small">{form.todoChecklist.length} {form.todoChecklist.length === 1 ? "item" : "items"}</span></div>
      <div className="edit-list">{form.todoChecklist.map((item, i) => <div key={i} className="edit-list-row"><span className="check-indicator">{item.completed ? <LuCheck /> : i + 1}</span><input aria-label={`Checklist item ${i + 1}`} required value={item.text} onChange={e => update("todoChecklist", form.todoChecklist.map((t, n) => n === i ? { ...t, text: e.target.value } : t))} /><button title="Remove item" type="button" className="icon-btn danger-text" onClick={() => update("todoChecklist", form.todoChecklist.filter((_, n) => n !== i))}><LuTrash2 /></button></div>)}</div>
      <div className="inline-input"><input aria-label="New checklist item" placeholder="Add a checklist item" value={todo} onChange={e => setTodo(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTodo(); } }} /><button type="button" className="btn secondary" onClick={addTodo}><LuPlus /> Add</button></div>
      <hr className="soft-divider" />
      <h2>Attachments</h2><p className="muted small">Attach links to related documents or resources.</p>
      <div className="edit-list">{form.attachments.map((url, i) => <div key={i} className="edit-list-row"><LuLink2 /><span className="overflow-text">{url}</span><button type="button" title="Remove attachment" className="icon-btn danger-text" onClick={() => update("attachments", form.attachments.filter((_, n) => n !== i))}><LuTrash2 /></button></div>)}</div>
      <div className="inline-input"><input type="text" aria-label="Attachment URL" placeholder="https://…" value={attachment} onChange={e => setAttachment(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addAttachment(); } }} /><button type="button" className="btn secondary" onClick={addAttachment}><LuPlus /> Add link</button></div>
    </div>
    <div className="form-side"><section className="surface form-panel"><h2>Assign to</h2><p className="muted small">Select one or more team members.</p><SearchField value={query} onChange={setQuery} placeholder="Find a member…" />
      <div className="member-select">{matching.map(u => <label className="member-option" key={u._id}><Avatar user={u} /><span><strong>{u.name}</strong><small>{u.email}</small></span><input type="checkbox" checked={form.assignedTo.includes(u._id)} onChange={e => update("assignedTo", e.target.checked ? [...form.assignedTo, u._id] : form.assignedTo.filter(id => id !== u._id))} /></label>)}{!matching.length && <p className="muted small">{users.length ? "No matching members." : "No members yet. Members can register an account first."}</p>}</div><p className="muted small">{form.assignedTo.length} selected</p></section>
      <section className="surface form-panel"><h2>{task ? "Save changes" : "Publish task"}</h2><p className="muted small">{task ? "Changes will update the existing task." : "Assigned members will see this task in their workspace."}</p>{error && <p className="form-error" role="alert">{error}</p>}<button type="submit" className="btn primary full" disabled={busy}><LuSave />{busy ? "Saving…" : task ? "Save changes" : "Create task"}</button><Link className="btn secondary full" to={task ? `${base}/tasks/${task._id}` : base + "/tasks"}>Cancel</Link></section>
    </div>
  </form>;
}
export default function CreateTask() {
  const { id } = useParams();
  const { user } = useAuth();
  const users = useResource(P.USERS.GET_ALL_USERS);
  const task = useResource(id ? P.TASKS.GET_TASK_BY_ID(id) : null);
  return <>
    <Link className="back-link" to={roleBase(user.role) + "/tasks"}><LuArrowLeft /> Back to tasks</Link>
    <PageHeader title={id ? "Edit task" : "Create task"} subtitle={id ? "Update the assignment and its checklist." : "Set up a task, choose a deadline and assign your team."} />
    <ResourceState resource={users}><ResourceState resource={task}>{users.data && (!id || task.data) && <TaskForm key={id || "new"} task={task.data} users={users.data} />}</ResourceState></ResourceState>
  </>;
}
